//! Links such as `cofob-messenger://chat/ridge/r12`.

use gpui::{App, SharedString};

use crate::{data::people::find_person, store::Messenger};

pub const SCHEME: &str = "cofob-messenger";

pub fn chat_link(chat: &str, message: Option<&str>) -> String {
    match message {
        Some(message) => format!("{SCHEME}://chat/{chat}/{message}"),
        None => format!("{SCHEME}://chat/{chat}"),
    }
}

/// Opens a chat, a message, or the chat of a person. Other addresses open in the browser.
pub fn open_link(url: &str, cx: &mut App) {
    let path = url
        .strip_prefix(SCHEME)
        .and_then(|rest| rest.strip_prefix("://chat/"));
    let Some(path) = path else {
        cx.open_url(url);
        return;
    };
    let (chat, message) = match path.split_once('/') {
        Some((chat, message)) => (chat, Some(message)),
        None => (path, None),
    };
    Messenger::change(cx, |messenger, cx| match message {
        Some(message) => messenger.open_message(chat, message, cx),
        None if find_person(chat).is_some() => {
            messenger.open_person(&SharedString::new(chat), cx);
        }
        None => messenger.open_chat(chat, cx),
    });
}
