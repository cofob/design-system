//! Dialogs that end with one choice.

use cofob_design_system::{
    Align, Gap, Link, Listbox, ListboxItem, SearchField, Size, Stack, StickerPlayback,
    TextFieldState, Toast, Tone,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString,
    Window, px,
};

use super::frame;
use crate::{
    chats::{chat_avatar, person_avatar},
    conversation::{emoji_picker, sticker_picture},
    data::{
        people::{ME, contacts},
        stickers::find_sticker,
    },
    format,
    store::{Dialog, Messenger},
    types::{Content, Id},
};

/// Starts a chat with a person, or sends the person as a contact.
pub struct PeopleDialog {
    dialog: Dialog,
}

impl PeopleDialog {
    pub fn new(dialog: Dialog) -> Self {
        Self { dialog }
    }
}

impl Render for PeopleDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let chat = match &self.dialog {
            Dialog::Contact { chat } => Some(chat.clone()),
            _ => None,
        };
        let title = if chat.is_some() {
            "Send a contact"
        } else {
            "New chat"
        };
        let items = contacts().iter().map(|person| {
            ListboxItem::new(person.id, person.name)
                .description(format!("@{}", person.username))
                .leading(person_avatar(person.id))
        });
        let list = Listbox::new("people", "People")
            .items(items)
            .value(Vec::<SharedString>::new())
            .open_on_click(true)
            .on_open(move |id, _, cx| {
                Messenger::change(cx, |messenger, cx| {
                    messenger.close_dialog(cx);
                    match &chat {
                        Some(chat) => {
                            let content = Content {
                                contact: Some(id.clone()),
                                ..Content::default()
                            };
                            messenger.send(chat, content, cx);
                        }
                        None => messenger.open_person(id, cx),
                    }
                });
            });
        frame(title, cx).child(list)
    }
}

pub struct ForwardDialog {
    chat: Id,
    messages: Vec<Id>,
    search: Entity<TextFieldState>,
}

impl ForwardDialog {
    pub fn new(chat: Id, messages: Vec<Id>, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let search = cx.new(|cx| TextFieldState::new(window, cx));
        cx.observe(&search, |_, _, cx| cx.notify()).detach();
        Self {
            chat,
            messages,
            search,
        }
    }
}

impl Render for ForwardDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let query = self.search.read(cx).value(cx).trim().to_lowercase();
        let messenger = Messenger::get(cx);
        let items: Vec<_> = messenger
            .sorted_chats()
            .into_iter()
            .filter(|chat| chat.can_write() && chat.title.to_lowercase().contains(&query))
            .map(|chat| {
                ListboxItem::new(chat.id.clone(), chat.title.clone())
                    .leading(chat_avatar(chat, Size::Sm))
            })
            .collect();
        let count = format::count(self.messages.len(), "message");
        let (chat, messages) = (self.chat.clone(), self.messages.clone());
        let list = Listbox::new("chats", "Chats")
            .items(items)
            .value(Vec::<SharedString>::new())
            .open_on_click(true)
            .on_open(move |to, _, cx| {
                Messenger::change(cx, |messenger, cx| {
                    messenger.close_dialog(cx);
                    messenger.forward(&chat, &messages, to, cx);
                    if to == "saved" {
                        messenger.show_toast(Toast::new("Saved").tone(Tone::Success), cx);
                    } else {
                        messenger.open_chat(to, cx);
                    }
                });
            });
        let search = SearchField::new(&self.search)
            .accessibility_label("Search chats")
            .placeholder("Search");
        frame(format!("Forward {count}"), cx)
            .child(Stack::new().gap(Gap::Sm).child(search).child(list))
    }
}

pub struct ReactionDialog {
    pub chat: Id,
    pub message: Id,
}

impl Render for ReactionDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let (chat, message) = (self.chat.clone(), self.message.clone());
        frame("React", cx).child(emoji_picker(move |emoji, _, cx| {
            Messenger::change(cx, |messenger, cx| {
                messenger.close_dialog(cx);
                messenger.toggle_reaction(&chat, &message, emoji, ME, cx);
            });
        }))
    }
}

pub struct StickerDialog {
    pub id: Id,
}

impl Render for StickerDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let picture = sticker_picture(&self.id, px(160.), StickerPlayback::Auto, cx);
        let known = find_sticker(&self.id);
        let title = known.map_or("Sticker", |(_, sticker)| sticker.label);
        let source = known.map(|(pack, _)| {
            Link::new("source", "Source of the sticker")
                .href(pack.source)
                .external(true)
        });
        frame(title, cx).child(
            Stack::new()
                .align(Align::Center)
                .child(picture)
                .children(source),
        )
    }
}
