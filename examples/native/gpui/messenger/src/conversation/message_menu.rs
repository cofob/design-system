use std::rc::Rc;

use cofob_design_system::{MenuEntry, MenuGroup, MenuItem, Toast, Tone};
use gpui::{App, ClipboardItem, Context, Window};

use super::Conversation;
use crate::{
    data::{
        emoji::{QUICK_REACTIONS, emoji_label},
        people::ME,
    },
    format::{self, plain_text, summarize},
    icons,
    links::chat_link,
    store::{Dialog, Messenger},
    types::{Chat, Id, Message, Status},
};

pub fn can_edit(message: &Message) -> bool {
    message.author == ME
        && message.forwarded_from.is_none()
        && message.content.text.is_some()
        && !message.event
}

pub fn message_menu(chat: &Chat, message: &Message) -> Vec<MenuEntry> {
    if message.event {
        return Vec::new();
    }
    let write = chat.can_write();
    let reactions = QUICK_REACTIONS.map(|emoji| {
        let own = message
            .reactions
            .iter()
            .any(|(id, people)| id == emoji && people.iter().any(|person| person == ME));
        MenuItem::new(format!("react:{emoji}"), emoji_label(emoji))
            .leading(emoji)
            .checkbox(own)
    });
    let more = MenuItem::new("more", "More…");
    let (pin, pin_icon) = if chat.pinned_messages.contains(&message.id) {
        ("Unpin", icons::PIN_OFF)
    } else {
        ("Pin", icons::PIN)
    };
    let failed = message.status == Some(Status::Failed);
    let items = [
        failed.then(|| MenuItem::new("retry", "Send again").icon(icons::ROTATE_CW)),
        write.then(|| MenuItem::new("reply", "Reply").icon(icons::REPLY)),
        Some(
            MenuItem::new("react", "React")
                .icon(icons::SMILE)
                .submenu(reactions.into_iter().chain([more])),
        ),
        Some(MenuItem::new("copy", "Copy").icon(icons::COPY)),
        Some(MenuItem::new("link", "Copy link").icon(icons::LINK_2)),
        can_edit(message).then(|| MenuItem::new("edit", "Edit").icon(icons::PENCIL)),
        write.then(|| MenuItem::new("pin", pin).icon(pin_icon)),
        Some(MenuItem::new("forward", "Forward").icon(icons::FORWARD)),
        Some(MenuItem::new("select", "Select").icon(icons::CIRCLE_CHECK)),
    ];
    let delete = MenuItem::new("delete", "Delete")
        .icon(icons::TRASH_2)
        .destructive(true);
    let items = items.into_iter().flatten().map(MenuEntry::from);
    items.chain([MenuGroup::new([delete]).into()]).collect()
}

fn copy(text: String, cx: &mut App) {
    cx.write_to_clipboard(ClipboardItem::new_string(text));
    let toast = Toast::new("Copied").tone(Tone::Success);
    Messenger::change(cx, |messenger, cx| messenger.show_toast(toast, cx));
}

pub fn copy_messages(messages: &[Rc<Message>], cx: &mut App) {
    let texts = messages.iter().map(|message| match &message.content.text {
        Some(text) => plain_text(text),
        None => summarize(message),
    });
    copy(texts.collect::<Vec<_>>().join("\n\n"), cx);
}

pub fn delete_messages(chat: &Id, ids: &[Id], cx: &mut App) {
    let title = match ids.len() {
        1 => "Message deleted".into(),
        count => format!("{} deleted", format::count(count, "message")),
    };
    Messenger::change(cx, |messenger, cx| {
        let deleted = messenger.delete_messages(chat, ids, cx);
        let toast = Toast::new(title).action("Undo", move |_, cx| {
            let deleted = deleted.clone();
            Messenger::change(cx, |messenger, cx| messenger.restore_messages(deleted, cx));
        });
        messenger.show_toast(toast, cx);
    });
}

impl Conversation {
    pub(super) fn run_message_action(
        &mut self,
        id: &Id,
        action: &str,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        let chat = self.chat.clone();
        let Some(message) = Messenger::get(cx).message(&chat, id).cloned() else {
            return;
        };
        let messenger = Messenger::global(cx);
        match action {
            "reply" => {
                messenger.update(cx, |messenger, cx| {
                    messenger.update_chat(&chat, cx, |chat| chat.reply_to = Some(id.clone()));
                });
                self.focus_text(window, cx);
            }
            "edit" => self
                .composer
                .update(cx, |composer, cx| composer.edit(&message, window, cx)),
            "copy" => copy_messages(&[message], cx),
            "link" => copy(chat_link(&chat, Some(id)), cx),
            "select" => self.select(Some(vec![id.clone()]), cx),
            "delete" => delete_messages(&chat, std::slice::from_ref(id), cx),
            _ => messenger.update(cx, |messenger, cx| match action {
                "pin" => messenger.toggle_pin(&chat, id, cx),
                "retry" => messenger.retry(&chat, id, cx),
                "more" => messenger.open_dialog(
                    Dialog::Reaction {
                        chat,
                        message: id.clone(),
                    },
                    cx,
                ),
                "forward" => messenger.open_dialog(
                    Dialog::Forward {
                        chat,
                        messages: vec![id.clone()],
                    },
                    cx,
                ),
                _ => {
                    if let Some(emoji) = action.strip_prefix("react:") {
                        messenger.toggle_reaction(&chat, id, emoji, ME, cx);
                    }
                }
            }),
        }
    }
}
