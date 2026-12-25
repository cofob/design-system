use cofob_design_system::{
    Badge, BadgeVariant, ButtonVariant, DropdownMenu, EmptyState, Icon, IconButton, IconButtonSize,
    Listbox, ListboxItem, MenuItem, Panel, PanelPadding, SearchField, Size, TabItem, Tabs,
    TextFieldState, Tone,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString,
    Styled as _, Window, div,
};

use super::{chat_avatar, chat_menu, run_chat_action, search::search_results};
use crate::{
    data::people::ME,
    format, icons,
    store::{Dialog, Messenger},
    types::{Chat, ChatKind, Id, Message, Status},
};

/// The folders with the chats, or the results of the search.
pub struct ChatList {
    /// The chat in the same window. A narrow window shows only the list.
    pub current: Option<Id>,
    search: Entity<TextFieldState>,
    folder: SharedString,
}

impl ChatList {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let search = cx.new(|cx| TextFieldState::new(window, cx));
        cx.observe(&search, |_, _, cx| cx.notify()).detach();
        cx.observe(&Messenger::global(cx), |_, _, cx| cx.notify())
            .detach();
        Self {
            current: None,
            search,
            folder: "all".into(),
        }
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut Context<Self>) {
        self.search
            .update(cx, |search, cx| search.focus(window, cx));
    }

    fn folders(&self, cx: &mut Context<Self>) -> Tabs {
        let messenger = Messenger::get(cx);
        let is_current = |chat: &Chat| self.current.as_ref() == Some(&chat.id);
        let chats: Vec<&Chat> = messenger
            .sorted_chats()
            .into_iter()
            .filter(|chat| !messenger.is_empty(chat) || is_current(chat))
            .collect();
        let mut folders: Vec<(SharedString, SharedString)> = vec![
            ("all".into(), "All".into()),
            ("unread".into(), "Unread".into()),
        ];
        let own = messenger.folders.iter();
        folders.extend(own.map(|folder| (folder.id.clone(), folder.name.clone())));
        folders.push(("archive".into(), "Archive".into()));
        let known = folders.iter().any(|(id, _)| *id == self.folder);
        let active = if known {
            self.folder.clone()
        } else {
            "all".into()
        };
        let belongs = |chat: &&&Chat| match active.as_ref() {
            "archive" => chat.archived,
            "all" => !chat.archived,
            "unread" => !chat.archived && (messenger.is_unread(chat) || is_current(chat)),
            id => {
                let folder = messenger.folders.iter().find(|folder| folder.id == id);
                !chat.archived && folder.is_some_and(|folder| folder.chats.contains(&chat.id))
            }
        };
        let items: Vec<ListboxItem> = chats
            .iter()
            .filter(belongs)
            .map(|chat| item(messenger, chat, is_current(chat)))
            .collect();
        let mut content = Some(items);
        let tabs = folders.into_iter().map(|(id, label)| {
            let tab = TabItem::new(id.clone(), label.clone()).fills(true);
            match content.take_if(|_| id == active) {
                Some(items) => tab.child(self.chats(items, &label)),
                None => tab,
            }
        });
        Tabs::new("folders", "Folders", tabs.collect::<Vec<_>>())
            .full_height()
            .value(active)
            .on_value_change(cx.listener(|this, folder: &SharedString, _, cx| {
                this.folder = folder.clone();
                cx.notify();
            }))
    }

    /// The list of one folder.
    fn chats(&self, items: Vec<ListboxItem>, folder: &str) -> Panel {
        let panel = Panel::new("chats-panel")
            .label(format!("{folder} chats"))
            .padding(PanelPadding::None);
        if items.is_empty() {
            return panel.child(EmptyState::new("No chats"));
        }
        let list = Listbox::new("chats", format!("{folder} chats"))
            .items(items)
            .value(self.current.clone())
            .open_on_click(true)
            .on_open(|id, _, cx| Messenger::change(cx, |messenger, cx| messenger.open_chat(id, cx)))
            .menu(|id, cx| {
                let messenger = Messenger::get(cx);
                let chat = messenger.chat(id);
                chat.map_or(Vec::new(), |chat| chat_menu(messenger, chat))
            })
            .on_menu_select(|id, action, _, cx| run_chat_action(id, action, cx));
        panel.child(list)
    }
}

/// The people who type, the draft, or the last message.
fn describe(messenger: &Messenger, chat: &Chat, last: Option<&Message>, current: bool) -> String {
    let typing = messenger.typing_names(&chat.id);
    if !typing.is_empty() {
        return match chat.kind {
            ChatKind::Group => format!("{}: typing…", typing.join(", ")),
            _ => "typing…".into(),
        };
    }
    if !chat.draft.is_empty() && !current {
        return format!("Draft: {}", chat.draft);
    }
    last.map_or("No messages".into(), |last| {
        format::summarize_in_chat(chat, last)
    })
}

pub fn status_icon(status: Status) -> (Icon, &'static str) {
    let (icon, label) = match status {
        Status::Sending => (icons::CLOCK, "Sending"),
        Status::Sent => (icons::CHECK, "Sent"),
        Status::Read => (icons::CHECK_CHECK, "Read"),
        Status::Failed => (icons::CIRCLE_ALERT, "Not sent"),
    };
    (Icon::new(icon), label)
}

fn item(messenger: &Messenger, chat: &Chat, current: bool) -> ListboxItem {
    let last = messenger.list(&chat.id).last();
    let unread = messenger.unread(chat);
    let zone = &messenger.options.time_zone;
    let time = last.map(|last| format::time(last.time, messenger.now(), zone));
    let item = ListboxItem::new(chat.id.clone(), chat.title.clone())
        .leading(chat_avatar(chat, Size::Md))
        .description(describe(messenger, chat, last.map(AsRef::as_ref), current))
        .meta(time.unwrap_or_default());
    let status = last
        .filter(|last| last.author == ME)
        .and_then(|last| last.status);
    let item = match status.map(status_icon) {
        Some((icon, label)) => item.meta_icon(icon, label),
        None => item,
    };

    let mut marks: Vec<gpui::AnyElement> = Vec::new();
    let mut names: Vec<String> = Vec::new();
    let mut add = |icon: &str, name: &str| {
        marks.push(Icon::new(icon).size(16.).into_any_element());
        names.push(name.into());
    };
    if unread.mention {
        add(icons::AT_SIGN, "Mentions you");
    }
    if chat.muted {
        add(icons::BELL_OFF, "Muted");
    }
    let new = unread.count > 0 || chat.marked_unread;
    if chat.pinned && !new {
        add(icons::PIN, "Pinned");
    }
    if new {
        let (text, name) = match unread.count {
            0 => ("•".into(), "Unread".into()),
            count => (count.to_string(), format::count(count, "new message")),
        };
        let tone = if chat.muted {
            Tone::Neutral
        } else {
            Tone::Accent
        };
        let badge = Badge::new(text)
            .id("unread")
            .tone(tone)
            .variant(BadgeVariant::Solid)
            .size(Size::Sm);
        marks.push(badge.into_any_element());
        names.push(name);
    }
    if marks.is_empty() {
        return item;
    }
    let marks = div().flex().items_center().gap_1().children(marks);
    item.trailing(marks).trailing_label(names.join(", "))
}

impl Render for ChatList {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let query: SharedString = self.search.read(cx).value(cx).trim().to_string().into();
        let button = |id: &'static str, label: &'static str, icon: &str| {
            IconButton::new(id, label)
                .icon(Icon::new(icon))
                .variant(ButtonVariant::Ghost)
                .size(IconButtonSize::Sm)
        };
        let new = DropdownMenu::new("new-menu", button("new", "New", icons::SQUARE_PEN))
            .item(MenuItem::new("chat", "New chat").shortcut("mod+n"))
            .item(MenuItem::new("group", "New group"))
            .on_select(|id, _, cx| {
                let dialog = if id == "chat" {
                    Dialog::NewChat
                } else {
                    Dialog::NewGroup
                };
                Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
            });
        let settings = button("settings", "Settings", icons::SETTINGS)
            .shortcut("mod+,")
            .on_click(|_, _, cx| {
                Messenger::change(cx, |messenger, cx| {
                    messenger.open_dialog(Dialog::Settings, cx);
                });
            });
        let search = SearchField::new(&self.search)
            .accessibility_label("Search")
            .placeholder("Search")
            .size(Size::Sm);
        let panel = Panel::new("list")
            .label("Chats")
            .padding(PanelPadding::None)
            .scrollable(!query.is_empty())
            .toolbar(search)
            .action(new)
            .action(settings);
        if query.is_empty() {
            panel.child(self.folders(cx))
        } else {
            panel.child(search_results(&query, window, cx))
        }
    }
}
