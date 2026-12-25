//! The open chat: the messages, the search, and the composer.

mod body;
mod composer;
mod emoji;
mod message_menu;
mod sticker;
mod thread;
mod uploads;

use std::rc::Rc;

use cofob_design_system::{
    ActionBar, Button, ButtonVariant, ChatMessage, ChatThreadHandle, DropdownMenu, EmptyState,
    Icon, IconButton, IconButtonSize, MessageQuote, Panel, PanelPadding, SearchField, Size, Text,
    TextEvent, TextFieldState,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, FocusHandle, InteractiveElement as _,
    IntoElement, ParentElement as _, Render, SharedString, Styled as _, WeakEntity, Window,
    actions, div, prelude::FluentBuilder as _,
};

pub use self::{
    body::{file_list, link_preview, photo_grid},
    emoji::emoji_picker,
    sticker::sticker_picture,
};
use self::{composer::Composer, thread::Range};
use crate::{
    app::Main,
    chats::{chat_avatar, chat_menu, run_chat_action},
    format, icons,
    store::{Dialog, Messenger},
    types::{Chat, Id, Message},
};

actions!(messenger, [Cancel]);

/// The key bindings of a conversation work in this context.
pub const CONTEXT: &str = "Conversation";

struct Search {
    field: Entity<TextFieldState>,
    /// The shown result, counted from the newest one.
    current: Option<usize>,
}

pub struct Conversation {
    pub chat: Id,
    /// The first new message when the chat was opened.
    unread_from: Option<Id>,
    thread: ChatThreadHandle,
    range: Range,
    /// The messages that `shown` has.
    source: Vec<Rc<Message>>,
    shown: Rc<[ChatMessage]>,
    /// The number of the last request to show a message.
    request: usize,
    selected: Option<Vec<Id>>,
    search: Option<Search>,
    composer: Entity<Composer>,
    focus: FocusHandle,
    main: WeakEntity<Main>,
}

impl Conversation {
    pub fn new(
        chat: &Chat,
        main: WeakEntity<Main>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        let messenger = Messenger::global(cx);
        cx.observe_in(&messenger, window, Self::update).detach();
        let state = messenger.read(cx);
        let list = state.list(&chat.id);
        let unread_from = state.unread(chat).first;
        let target = state.target.as_ref().map(|target| &target.message);
        let range = Range::around(list, target.or(unread_from.as_ref()));
        let mut conversation = Self {
            chat: chat.id.clone(),
            unread_from,
            thread: ChatThreadHandle::new(),
            range,
            source: Vec::new(),
            shown: Rc::new([]),
            request: 0,
            selected: None,
            search: None,
            composer: cx.new(|cx| Composer::new(chat, window, cx)),
            focus: cx.focus_handle(),
            main,
        };
        // The messenger is in use now, so the message shows and the chat is read a moment later.
        cx.defer_in(window, |this, window, cx| {
            this.update(Messenger::global(cx), window, cx);
        });
        conversation.read_messages(cx);
        conversation
    }

    /// Runs after each change of the messenger.
    fn update(
        &mut self,
        messenger: Entity<Messenger>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.read_messages(cx);
        let state = messenger.read(cx);
        let open = state.open.as_ref().is_none_or(|open| *open == self.chat);
        let target = state.target.clone().filter(|_| open);
        if state.active
            && state
                .chat(&self.chat)
                .is_some_and(|chat| state.is_unread(chat))
        {
            let chat = self.chat.clone();
            cx.defer(move |cx| {
                Messenger::change(cx, |messenger, cx| messenger.mark_read(&chat, cx));
            });
        }
        if let Some(target) = target.filter(|target| target.request != self.request) {
            self.request = target.request;
            let messenger = messenger.read(cx);
            self.range.show(messenger.list(&self.chat), &target.message);
            self.read_messages(cx);
            // The thread needs a frame with the message.
            cx.on_next_frame(window, move |this, window, cx| {
                this.thread.show_message(target.message, window, cx);
                if let Some(search) = &this.search {
                    search.field.update(cx, |field, cx| field.focus(window, cx));
                }
            });
        }
        cx.notify();
    }

    pub fn has_focus(&self, window: &Window, cx: &App) -> bool {
        self.focus.contains_focused(window, cx)
    }

    /// Moves the focus to the message field. A channel without one gets the focus as a whole.
    pub fn focus_text(&self, window: &mut Window, cx: &mut Context<Self>) {
        let chat = Messenger::get(cx).chat(&self.chat);
        if !chat.is_some_and(Chat::can_write) {
            return self.focus.focus(window, cx);
        }
        self.composer
            .update(cx, |composer, cx| composer.focus(window, cx));
    }

    fn start_search(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let field = cx.new(|cx| TextFieldState::new(window, cx));
        cx.subscribe_in(&field, window, |this, _, event, _, cx| match event {
            TextEvent::Change => {
                if let Some(search) = &mut this.search {
                    search.current = None;
                }
                cx.notify();
            }
            TextEvent::Submit => this.show_result(1, cx),
            TextEvent::Focus | TextEvent::Blur => {}
        })
        .detach();
        self.search = Some(Search {
            field: field.clone(),
            current: None,
        });
        // The field takes the focus when it is in the window.
        cx.on_next_frame(window, move |_, window, cx| {
            field.update(cx, |field, cx| field.focus(window, cx));
        });
        cx.notify();
    }

    fn stop_search(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.search = None;
        self.focus_text(window, cx);
        cx.notify();
    }

    /// The messages with the text of the search, the newest one first.
    fn found(&self, cx: &App) -> Vec<Id> {
        let Some(search) = &self.search else {
            return Vec::new();
        };
        let query = search.field.read(cx).value(cx).trim().to_lowercase();
        if query.is_empty() {
            return Vec::new();
        }
        let list = Messenger::get(cx).list(&self.chat).iter().rev();
        list.filter(|message| {
            let text = message.content.text.as_ref();
            text.is_some_and(|text| text.to_lowercase().contains(&query))
        })
        .map(|message| message.id.clone())
        .collect()
    }

    /// Goes to an older or a newer result.
    fn show_result(&mut self, step: isize, cx: &mut Context<Self>) {
        let found = self.found(cx);
        let Some(search) = self.search.as_mut().filter(|_| !found.is_empty()) else {
            return;
        };
        let last = search.current.map_or(-1, |current| current as isize);
        let next = (last + step).rem_euclid(found.len() as isize) as usize;
        search.current = Some(next);
        let chat = self.chat.clone();
        Messenger::change(cx, |messenger, cx| {
            messenger.open_message(&chat, &found[next], cx);
        });
        cx.notify();
    }

    pub(self) fn select(&mut self, selected: Option<Vec<Id>>, cx: &mut Context<Self>) {
        self.selected = selected;
        cx.notify();
    }

    fn cancel(&mut self, _: &Cancel, window: &mut Window, cx: &mut Context<Self>) {
        if self.selected.is_some() {
            self.select(None, cx);
            self.focus_text(window, cx);
        } else if self.search.is_some() {
            self.stop_search(window, cx);
        } else {
            cx.propagate();
        }
    }

    fn search_bar(&self, search: &Search, cx: &mut Context<Self>) -> Panel {
        let found = self.found(cx).len();
        let empty = search.field.read(cx).value(cx).trim().is_empty();
        let result = match search.current {
            _ if empty => String::new(),
            _ if found == 0 => "No results".into(),
            None => format!("{found} found"),
            Some(current) => format!("{} of {found}", current + 1),
        };
        bar("search-bar", "Search in this chat")
            .toolbar(
                SearchField::new(&search.field)
                    .accessibility_label("Search in this chat")
                    .placeholder("Search")
                    .size(Size::Sm),
            )
            .action(Text::new(result).id("results").size(Size::Sm))
            .action(
                small_button("older", "Older result", icons::CHEVRON_UP)
                    .disabled(found == 0)
                    .on_click(cx.listener(|this, _, _, cx| this.show_result(1, cx))),
            )
            .action(
                small_button("newer", "Newer result", icons::CHEVRON_DOWN)
                    .disabled(found == 0)
                    .on_click(cx.listener(|this, _, _, cx| this.show_result(-1, cx))),
            )
            .action(
                small_button("close-search", "Close search", icons::X)
                    .on_click(cx.listener(|this, _, window, cx| this.stop_search(window, cx))),
            )
    }

    fn selection_bar(&self, selected: &[Id], cx: &mut Context<Self>) -> ActionBar {
        let list = Messenger::get(cx).list(&self.chat);
        let messages: Vec<Rc<Message>> = list
            .iter()
            .filter(|message| selected.contains(&message.id))
            .cloned()
            .collect();
        let ids: Vec<Id> = messages.iter().map(|message| message.id.clone()).collect();
        let none = ids.is_empty();
        let count = format::count(ids.len(), "message");
        let (chat, deleted) = (self.chat.clone(), ids.clone());
        ActionBar::new()
            .child(Text::new(count).id("selected-count").size(Size::Sm))
            .action(
                small_button("copy", "Copy", icons::COPY)
                    .disabled(none)
                    .on_click(cx.listener(move |this, _, _, cx| {
                        message_menu::copy_messages(&messages, cx);
                        this.select(None, cx);
                    })),
            )
            .action({
                let chat = chat.clone();
                small_button("forward", "Forward", icons::FORWARD)
                    .disabled(none)
                    .on_click(cx.listener(move |this, _, _, cx| {
                        let dialog = Dialog::Forward {
                            chat: chat.clone(),
                            messages: ids.clone(),
                        };
                        Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
                        this.select(None, cx);
                    }))
            })
            .action(
                small_button("delete", "Delete", icons::TRASH_2)
                    .disabled(none)
                    .on_click(cx.listener(move |this, _, _, cx| {
                        message_menu::delete_messages(&chat, &deleted, cx);
                        this.select(None, cx);
                    })),
            )
            .action(
                small_button("cancel", "Cancel", icons::X)
                    .on_click(cx.listener(|this, _, _, cx| this.select(None, cx))),
            )
    }

    fn footer(&self, chat: &Chat, cx: &mut Context<Self>) -> AnyElement {
        if let Some(selected) = &self.selected {
            return self.selection_bar(selected, cx).into_any_element();
        }
        if chat.can_write() {
            return self.composer.clone().into_any_element();
        }
        let id = chat.id.clone();
        Button::new("mute", if chat.muted { "Unmute" } else { "Mute" })
            .variant(ButtonVariant::Ghost)
            .full_width(true)
            .on_click(move |_, _, cx| run_chat_action(&id, "mute", cx))
            .into_any_element()
    }
}

/// An area above the messages.
fn bar(id: &'static str, label: &'static str) -> Panel {
    Panel::new(id)
        .label(label)
        .padding(PanelPadding::None)
        .scrollable(false)
}

fn small_button(id: &'static str, label: &'static str, icon: &str) -> IconButton {
    IconButton::new(id, label)
        .icon(Icon::new(icon))
        .variant(ButtonVariant::Ghost)
        .size(IconButtonSize::Sm)
}

/// The last pinned message.
fn pinned_bar(chat: &Chat, messenger: &Messenger) -> Option<Panel> {
    let mut list = messenger.list(&chat.id).iter().rev();
    let pinned = list.find(|message| chat.pinned_messages.contains(&message.id))?;
    let (chat_id, id) = (chat.id.clone(), pinned.id.clone());
    let quote = MessageQuote::new("pinned", "Pinned message", format::summarize(pinned))
        .remove_label("Unpin")
        .on_select({
            let (chat, id) = (chat_id.clone(), id.clone());
            move |_, cx| {
                Messenger::change(cx, |messenger, cx| messenger.open_message(&chat, &id, cx));
            }
        })
        .when(chat.can_write(), |quote| {
            quote.on_remove(move |_, cx| {
                Messenger::change(cx, |messenger, cx| messenger.toggle_pin(&chat_id, &id, cx));
            })
        });
    Some(bar("pinned-bar", "Pinned message").toolbar(quote))
}

impl Render for Conversation {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let messenger = Messenger::get(cx);
        let Some(chat) = messenger.chat(&self.chat).cloned() else {
            return EmptyState::new("No chat is open").into_any_element();
        };
        let description: SharedString = messenger.describe_now(&chat).into();
        let menu = DropdownMenu::new(
            "chat-menu",
            small_button("chat-menu-button", "Chat menu", icons::ELLIPSIS_VERTICAL),
        )
        .items(chat_menu(messenger, &chat))
        .on_select({
            let id = chat.id.clone();
            move |action, _, cx| run_chat_action(&id, action, cx)
        });
        let above = match &self.search {
            Some(search) => Some(self.search_bar(search, cx)),
            None => pinned_bar(&chat, messenger),
        };
        let main = self.main.upgrade();
        let main = main.map(|main| (main.read(cx).narrow, main.read(cx).info_open()));
        let (narrow, info_open) = main.unwrap_or_default();
        let toggle_info = self.main.clone();
        let avatar = div()
            .flex()
            .items_center()
            .when(narrow, |this| {
                let back = small_button("back", "Back to chats", icons::ARROW_LEFT);
                this.gap_1().child(back.on_click(|_, _, cx| {
                    Messenger::change(cx, Messenger::close_chat);
                }))
            })
            .child(chat_avatar(&chat, Size::Sm));
        let searching = self.search.is_some();
        let panel = Panel::new("conversation")
            .title(chat.title.clone())
            .description(description)
            .padding(PanelPadding::None)
            .scrollable(false)
            .leading(avatar)
            .action(
                small_button("search", "Search in this chat", icons::SEARCH)
                    .pressed(searching)
                    .on_click(cx.listener(move |this, _, window, cx| {
                        if this.search.is_some() {
                            this.stop_search(window, cx);
                        } else {
                            this.start_search(window, cx);
                        }
                    })),
            )
            .action(
                small_button("information", "Information", icons::PANEL_RIGHT)
                    .pressed(info_open)
                    .on_click(move |_, window, cx| {
                        toggle_info
                            .update(cx, |main, cx| main.toggle_info(window, cx))
                            .ok();
                    }),
            )
            .action(menu)
            .footer(self.footer(&chat, cx))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .size_full()
                    .min_h_0()
                    .children(above.map(|bar| div().flex_none().child(bar)))
                    .child(div().flex_1().min_h_0().child(self.thread(&chat, cx))),
            );
        div()
            .size_full()
            .key_context(CONTEXT)
            .track_focus(&self.focus)
            .on_action(cx.listener(Self::cancel))
            .child(panel)
            .into_any_element()
    }
}
