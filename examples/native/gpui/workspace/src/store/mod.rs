//! The data of the app. All changes go through [`Workspace::change`], and the device saves them soon after.

pub mod files;
mod notes;
mod saved;
mod tasks;

use std::{path::PathBuf, time::Duration};

use cofob_design_system::{Theme, Toast, ToastProvider};
use gpui::{App, AppContext as _, Context, Entity, Global, SharedString, Task};
use jiff::{Timestamp, tz::TimeZone};

use crate::{
    data::Data,
    format::Format,
    types::{Id, Person, Presence, Settings, YOU},
};

const SAVE_DELAY: Duration = Duration::from_millis(300);

/// What the app takes from the system. The tests have a fixed time and no folder.
#[derive(Clone)]
pub struct Options {
    /// Without a time, the clock of the system.
    pub now: Option<Timestamp>,
    pub time_zone: TimeZone,
    /// The data and the files are here. Without a folder, nothing stays.
    pub folder: Option<PathBuf>,
    /// Uses the speaker.
    pub devices: bool,
}

impl Options {
    pub fn system() -> Self {
        Self {
            now: None,
            time_zone: TimeZone::system(),
            folder: files::data_folder(),
            devices: true,
        }
    }
}

pub struct Workspace {
    pub options: Options,
    pub data: Data,
    pub settings: Settings,
    /// Set in the menu of the user. Uploads then fail.
    pub connected: bool,
    /// False if the disk does not accept the data.
    pub saved: bool,
    pub toasts: Entity<ToastProvider>,
    next_id: usize,
    saving: Option<Task<()>>,
}

struct Shared(Entity<Workspace>);

impl Global for Shared {}

impl Workspace {
    /// Reads the data and makes them available in the whole app.
    pub fn start(options: Options, cx: &mut App) {
        let saved = options.folder.as_deref().and_then(saved::read);
        let (data, settings) = match saved {
            Some(saved) => (saved.data, saved.settings),
            None => (Data::sample(&format(&options)), Settings::default()),
        };
        let toasts = cx.new(|_| ToastProvider::new());
        let workspace = cx.new(|_| Self {
            options,
            data,
            settings,
            connected: true,
            saved: true,
            toasts,
            next_id: 0,
            saving: None,
        });
        cx.set_global(Shared(workspace.clone()));
        workspace.read(cx).clean_files(cx);
        workspace.update(cx, |workspace, cx| workspace.apply_settings(cx));
        // The button in the bar at the top changes the theme too.
        Theme::on_color_mode_change(cx, |mode, cx| {
            if Self::get(cx).settings.color_mode != mode.into() {
                Self::change_settings(cx, |settings| settings.color_mode = mode.into());
            }
        })
        .detach();
        let weak = workspace.downgrade();
        cx.on_app_quit(move |cx| {
            weak.update(cx, |workspace, _| {
                if workspace.saving.is_some() {
                    workspace.save();
                }
            })
            .ok();
            std::future::ready(())
        })
        .detach();
    }

    fn clean_files(&self, cx: &App) {
        if self.options.folder.is_some() {
            let (folder, files) = (self.files_folder(), self.data.files.clone());
            cx.background_spawn(async move { files::clean(&folder, &files) })
                .detach();
        }
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    pub fn get(cx: &App) -> &Self {
        cx.global::<Shared>().0.read(cx)
    }

    /// Changes the data from any part of the app.
    pub fn change<R>(cx: &mut App, change: impl FnOnce(&mut Self, &mut Context<Self>) -> R) -> R {
        Self::global(cx).update(cx, |workspace, cx| {
            let result = change(workspace, cx);
            workspace.changed(cx);
            result
        })
    }

    /// Shows the change and saves it soon.
    fn changed(&mut self, cx: &mut Context<Self>) {
        cx.notify();
        if self.options.folder.is_none() || self.saving.is_some() {
            return;
        }
        let timer = cx.background_executor().timer(SAVE_DELAY);
        self.saving = Some(cx.spawn(async move |this, cx| {
            timer.await;
            this.update(cx, |this, cx| {
                this.save();
                cx.notify();
            })
            .ok();
        }));
    }

    fn save(&mut self) {
        // The task that runs now keeps going without its handle only to the end of this function.
        if let Some(saving) = self.saving.take() {
            saving.detach();
        }
        if let Some(folder) = &self.options.folder {
            let state = saved::Saved::new(self.data.clone(), self.settings);
            self.saved = saved::write(folder, &state).is_ok();
        }
    }

    /// The size of the saved data in bytes, without the files.
    pub fn saved_size(&self) -> u64 {
        self.options.folder.as_deref().map_or(0, saved::size)
    }

    pub fn format(&self) -> Format {
        format(&self.options)
    }

    fn now(&self) -> Timestamp {
        self.format().now
    }

    fn create_id(&mut self) -> Id {
        self.next_id += 1;
        format!("{:x}-{}", self.now().as_millisecond(), self.next_id).into()
    }

    pub fn show_toast(&self, toast: impl Into<Toast>, cx: &mut App) {
        self.toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
    }

    /// Shows a message from a page.
    pub fn toast(toast: impl Into<Toast>, cx: &mut App) {
        let toasts = Self::get(cx).toasts.clone();
        toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
    }

    /// Shows that an item is deleted, with a button that brings it back.
    fn show_deleted(
        &self,
        title: &'static str,
        restore: impl FnOnce(&mut Self) + 'static,
        cx: &mut App,
    ) {
        let restore = std::cell::Cell::new(Some(restore));
        let toast = Toast::new(title).action("Undo", move |_, cx| {
            if let Some(restore) = restore.take() {
                Self::change(cx, |workspace, _| restore(workspace));
            }
        });
        self.show_toast(toast, cx);
    }

    /// Gives the settings to the design system.
    fn apply_settings(&self, cx: &mut App) {
        Theme::set_color_mode(self.settings.color_mode.into(), cx);
        Theme::set_density(self.settings.density.into(), cx);
    }

    pub fn change_settings(cx: &mut App, change: impl FnOnce(&mut Settings)) {
        Self::change(cx, |workspace, cx| {
            change(&mut workspace.settings);
            workspace.apply_settings(cx);
        });
    }

    /// Starts again with the first data. The settings stay.
    pub fn reset(&mut self) {
        files::remove(&self.files_folder());
        self.data = Data::sample(&self.format());
        self.connected = true;
    }

    // People

    pub fn person(&self, id: &str) -> &Person {
        let people = &self.data.people;
        let person = people.iter().find(|person| person.id == id);
        person.unwrap_or(&people[0])
    }

    pub fn you(&self) -> &Person {
        self.person(YOU)
    }

    fn change_you(&mut self, change: impl FnOnce(&mut Person)) {
        if let Some(you) = self.data.people.iter_mut().find(|person| person.id == YOU) {
            change(you);
        }
    }

    /// Changes the name of the user, also in the notes that mention it.
    pub fn rename(&mut self, name: SharedString) {
        let before = format!("@{}", self.you().first_name());
        self.change_you(|you| you.name = name);
        let after = format!("@{}", self.you().first_name());
        for note in &mut self.data.notes {
            if before != after && note.body.contains(&before) {
                note.body = note.body.replace(&before, &after).into();
            }
        }
    }

    pub fn set_role(&mut self, role: SharedString) {
        self.change_you(|you| you.role = role);
    }

    pub fn set_presence(&mut self, presence: Presence) {
        self.change_you(|you| you.presence = presence);
    }

    // Notifications

    pub fn unread_notifications(&self) -> usize {
        let notifications = self.data.notifications.iter();
        notifications.filter(|item| !item.read).count()
    }

    pub fn mark_notifications_read(&mut self) {
        for notification in &mut self.data.notifications {
            notification.read = true;
        }
    }
}

fn format(options: &Options) -> Format {
    Format {
        time_zone: options.time_zone.clone(),
        now: options.now.unwrap_or_else(Timestamp::now),
        fixed: options.now.is_some(),
    }
}
