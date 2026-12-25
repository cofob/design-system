//! The state of the messenger. The dialogs, the simulation, and the notifications change it with the functions in
//! `actions`.

mod actions;
pub mod files;
mod saved;
mod select;
mod simulation;

use std::{collections::BTreeMap, path::PathBuf, rc::Rc, time::Duration};

use cofob_design_system::{
    ColorMode, Density, Theme, Toast, ToastProvider, Tone, set_animated_stickers,
};
use gpui::{App, AppContext as _, Context, Entity, Global, Task};
use jiff::{Timestamp, tz::TimeZone};

use self::saved::Found;
use crate::{
    data::seed::seed,
    types::{Chat, Folder, Id, Message, Mode, Settings, Space, Status, Typing},
};

pub type Messages = BTreeMap<Id, Vec<Rc<Message>>>;

/// What the app takes from the system. The tests have a fixed time and no folder.
#[derive(Clone)]
pub struct Options {
    pub now: fn() -> Timestamp,
    pub time_zone: TimeZone,
    /// The state, the files, and the stickers are here. Without a folder, nothing stays.
    pub folder: Option<PathBuf>,
    /// Uses the speaker, the microphone, and the network.
    pub devices: bool,
}

impl Options {
    pub fn system() -> Self {
        Self {
            now: Timestamp::now,
            time_zone: TimeZone::system(),
            folder: files::data_folder(),
            devices: true,
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub enum Dialog {
    NewChat,
    NewGroup,
    Settings,
    Sticker { id: Id },
    Poll { chat: Id },
    Place { chat: Id },
    Contact { chat: Id },
    Members { chat: Id },
    Reaction { chat: Id, message: Id },
    Forward { chat: Id, messages: Vec<Id> },
}

/// A message to show. The number is new for each request, so that the same message can show again.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Target {
    pub message: Id,
    pub request: usize,
}

pub struct Messenger {
    pub options: Options,
    /// The time zone and the times of the first data depend on the first start.
    seeded_at: Timestamp,
    /// A reset starts a new session.
    pub session: usize,
    /// The device saves only the differences from these messages.
    seed: Messages,
    pub chats: Vec<Chat>,
    pub messages: Messages,
    pub folders: Vec<Folder>,
    pub settings: Settings,
    /// The people who write now.
    pub typing: Typing,
    /// The number of messages that came on their own.
    events: usize,
    /// The open chat. A wide window shows the last one if none is open.
    pub open: Option<Id>,
    pub last_chat: Id,
    pub target: Option<Target>,
    pub dialog: Option<Dialog>,
    /// The person looks at the window.
    pub active: bool,
    /// Whether the device keeps the changes.
    pub saved: bool,
    /// The disk has data that the app cannot read and cannot move. A save would replace it.
    blocked: bool,
    pub toasts: Entity<ToastProvider>,
    /// The message of the last notification of each chat.
    notified: BTreeMap<Id, Id>,
    next_id: usize,
    timers: BTreeMap<String, Task<()>>,
}

struct Shared(Entity<Messenger>);

impl Global for Shared {}

impl Messenger {
    /// Reads the state and makes it available in the whole app.
    pub fn start(options: Options, cx: &mut App) -> Entity<Self> {
        let messenger = cx.new(|cx| Self::new(options, cx));
        cx.set_global(Shared(messenger.clone()));
        messenger.update(cx, |messenger, cx| {
            messenger.apply_settings(cx);
            messenger.start_events(cx);
        });
        let weak = messenger.downgrade();
        cx.on_app_quit(move |cx| {
            weak.update(cx, |messenger, _| messenger.save_now()).ok();
            std::future::ready(())
        })
        .detach();
        messenger
    }

    fn new(options: Options, cx: &mut Context<Self>) -> Self {
        let found = options
            .folder
            .as_deref()
            .map_or(Found::Nothing, saved::read);
        let (toast, blocked) = (unreadable(&found), matches!(found, Found::Blocked(_)));
        let saved = match found {
            Found::Saved(saved) => Some(*saved),
            _ => None,
        };
        let now = (options.now)();
        let seeded_at = saved.as_ref().map_or(now, |saved| saved.seeded_at);
        let first = seed(seeded_at, &options.time_zone);
        let seed: Messages = first
            .messages
            .into_iter()
            .map(|(id, list)| (id, list.into_iter().map(Rc::new).collect()))
            .collect();
        let mut messenger = Self {
            seeded_at,
            session: 0,
            messages: seed.clone(),
            seed,
            chats: first.chats,
            folders: first.folders,
            settings: Settings::default(),
            typing: Typing::new(),
            events: 0,
            open: None,
            last_chat: "ridge".into(),
            target: None,
            dialog: None,
            active: true,
            saved: options.folder.is_some() && !blocked,
            blocked,
            toasts: cx.new(|_| ToastProvider::new()),
            notified: BTreeMap::new(),
            next_id: 0,
            timers: BTreeMap::new(),
            options,
        };
        if let Some(saved) = saved {
            messenger.restore(saved);
        }
        if let Some(toast) = toast {
            messenger.show_toast(toast, cx);
        }
        messenger
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    pub fn get(cx: &App) -> &Self {
        cx.global::<Shared>().0.read(cx)
    }

    /// Changes the state from any part of the app.
    pub fn change<R>(cx: &mut App, change: impl FnOnce(&mut Self, &mut Context<Self>) -> R) -> R {
        Self::global(cx).update(cx, change)
    }

    pub fn show_toast(&self, toast: impl Into<Toast>, cx: &mut App) {
        self.toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
    }

    /// The folder for photos, files, and voice messages.
    pub fn files_folder(&self) -> PathBuf {
        let folder = self.options.folder.clone();
        folder.unwrap_or_else(|| std::env::temp_dir().join("cofob-messenger"))
    }

    pub fn now(&self) -> Timestamp {
        (self.options.now)()
    }

    fn create_id(&mut self, kind: &str) -> Id {
        self.next_id += 1;
        let time = self.now().as_millisecond();
        format!("{kind}-{time:x}-{}", self.next_id).into()
    }

    /// Shows the change and saves it soon.
    fn changed(&mut self, cx: &mut Context<Self>) {
        cx.notify();
        if self.options.folder.is_some() && !self.timers.contains_key("save") {
            self.after("save".into(), Duration::from_millis(300), cx, |this, cx| {
                let saved = this.save_now();
                if saved != this.saved {
                    this.saved = saved;
                    cx.notify();
                }
            });
        }
    }

    /// Runs a task later. Another task with the same key replaces it.
    fn after(
        &mut self,
        key: String,
        delay: Duration,
        cx: &mut Context<Self>,
        task: impl FnOnce(&mut Self, &mut Context<Self>) + 'static,
    ) {
        let timer = cx.background_executor().timer(delay);
        let name = key.clone();
        let job = cx.spawn(async move |this, cx| {
            timer.await;
            this.update(cx, |this, cx| {
                // The task keeps running until this block ends, also without the map.
                let _done = this.timers.remove(&name);
                task(this, cx);
            })
            .ok();
        });
        self.timers.insert(key, job);
    }

    /// Gives the settings to the design system.
    fn apply_settings(&self, cx: &mut App) {
        let color_mode = match self.settings.color_mode {
            Mode::Light => ColorMode::Light,
            Mode::Dark => ColorMode::Dark,
            Mode::System => ColorMode::System,
        };
        let density = match self.settings.density {
            Space::Comfortable => Density::Comfortable,
            Space::Compact => Density::Compact,
            Space::Dense => Density::Dense,
        };
        Theme::set_color_mode(color_mode, cx);
        Theme::set_density(density, cx);
        set_animated_stickers(self.settings.stickers, cx);
    }

    pub fn change_settings(&mut self, cx: &mut Context<Self>, change: impl FnOnce(&mut Settings)) {
        change(&mut self.settings);
        self.apply_settings(cx);
        self.changed(cx);
    }

    /// Starts again with the first data. The settings stay.
    pub fn reset(&mut self, cx: &mut Context<Self>) {
        self.timers.clear();
        if let Some(folder) = &self.options.folder {
            saved::remove(folder);
        }
        let settings = self.settings;
        let (toasts, active) = (self.toasts.clone(), self.active);
        let session = self.session + 1;
        *self = Self::new(self.options.clone(), cx);
        self.settings = settings;
        self.toasts = toasts;
        self.active = active;
        self.session = session;
        self.start_events(cx);
        self.changed(cx);
    }

    fn restore(&mut self, saved: saved::Saved) {
        for (id, removed) in &saved.removed {
            if let Some(list) = self.messages.get_mut(id) {
                list.retain(|message| !removed.contains(&message.id));
            }
        }
        for (id, changed) in saved.changed {
            let list = self.messages.entry(id).or_default();
            for mut message in changed {
                // The app closed before this message was sent.
                if message.status == Some(Status::Sending) {
                    message.status = Some(Status::Failed);
                }
                let message = Rc::new(message);
                match list.iter_mut().find(|known| known.id == message.id) {
                    Some(known) => *known = message,
                    None => list.push(message),
                }
            }
            list.sort_by_key(|message| message.time);
        }
        self.chats = saved.chats;
        self.folders = saved.folders;
        self.settings = saved.settings;
        self.events = saved.events;
        self.last_chat = saved.last_chat;
    }

    /// Returns whether the device has the state.
    pub fn save_now(&self) -> bool {
        let Some(folder) = self.options.folder.as_ref().filter(|_| !self.blocked) else {
            return false;
        };
        let mut changed = BTreeMap::new();
        let mut removed = BTreeMap::new();
        for (id, list) in &self.messages {
            let empty = Vec::new();
            let original = self.seed.get(id).unwrap_or(&empty);
            let known: std::collections::HashSet<_> = original.iter().map(Rc::as_ptr).collect();
            let new: Vec<Message> = list
                .iter()
                .filter(|message| !known.contains(&Rc::as_ptr(message)))
                .map(|message| message.as_ref().clone())
                .collect();
            let ids: std::collections::HashSet<_> =
                list.iter().map(|message| message.id.clone()).collect();
            let gone: Vec<Id> = original
                .iter()
                .filter(|message| !ids.contains(&message.id))
                .map(|message| message.id.clone())
                .collect();
            if !new.is_empty() {
                changed.insert(id.clone(), new);
            }
            if !gone.is_empty() {
                removed.insert(id.clone(), gone);
            }
        }
        let state = saved::Saved {
            version: saved::VERSION,
            seeded_at: self.seeded_at,
            chats: self.chats.clone(),
            changed,
            removed,
            folders: self.folders.clone(),
            settings: self.settings,
            events: self.events,
            last_chat: self.last_chat.clone(),
        };
        saved::write(folder, &state).is_ok()
    }

    /// The size of the state on the device in bytes.
    pub fn saved_size(&self) -> u64 {
        self.options.folder.as_deref().map_or(0, saved::size)
    }
}

/// Says where the data is that the app did not read.
fn unreadable(found: &Found) -> Option<Toast> {
    let (path, text) = match found {
        Found::Nothing | Found::Saved(_) => return None,
        Found::Kept(path) => (
            path,
            "The chats start with the first data. The old data is in",
        ),
        Found::Blocked(path) => (
            path,
            "The app does not save changes, so that it does not replace",
        ),
    };
    let toast = Toast::new("The saved chats are not readable")
        .description(format!("{text} {}", path.display()))
        .tone(Tone::Warning);
    Some(toast.duration(Duration::ZERO))
}
