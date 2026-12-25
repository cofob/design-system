//! Answers about the state.

use std::rc::Rc;

use super::Messenger;
use crate::{
    data::people::{ME, find_person, first_name},
    format,
    types::{Chat, ChatKind, Id, Message},
};

#[derive(Default)]
pub struct Unread {
    pub count: usize,
    /// One of the messages has the name of the user.
    pub mention: bool,
    /// The first new message.
    pub first: Option<Id>,
}

/// Whether the text has `@name` as a word.
pub fn mentions(text: &str, username: &str) -> bool {
    let sign = format!("@{username}");
    text.match_indices(&sign).any(|(start, _)| {
        let before = text[..start].chars().next_back();
        let after = text[start + sign.len()..].chars().next();
        before.is_none_or(char::is_whitespace)
            && after.is_none_or(|char| !(char.is_alphanumeric() || char == '_'))
    })
}

impl Messenger {
    pub fn chat(&self, id: &str) -> Option<&Chat> {
        self.chats.iter().find(|chat| chat.id == id)
    }

    pub fn list(&self, chat: &str) -> &[Rc<Message>] {
        self.messages.get(chat).map_or(&[], Vec::as_slice)
    }

    pub fn message(&self, chat: &str, id: &str) -> Option<&Rc<Message>> {
        self.list(chat).iter().find(|message| message.id == id)
    }

    pub fn unread(&self, chat: &Chat) -> Unread {
        let mut unread = Unread::default();
        for message in self.list(&chat.id).iter().rev() {
            if message.time <= chat.read_time {
                break;
            }
            if message.author == ME || message.event {
                continue;
            }
            let text = message.content.text.as_deref().unwrap_or_default();
            unread.count += 1;
            unread.mention |= mentions(text, "robin");
            unread.first = Some(message.id.clone());
        }
        unread
    }

    pub fn is_unread(&self, chat: &Chat) -> bool {
        chat.marked_unread || self.unread(chat).count > 0
    }

    /// The number in the title of the window.
    pub fn unread_count(&self) -> usize {
        self.chats
            .iter()
            .filter(|chat| !chat.muted && !chat.archived)
            .map(|chat| self.unread(chat).count)
            .sum()
    }

    /// Pinned chats first, then the chats with the last messages.
    pub fn sorted_chats(&self) -> Vec<&Chat> {
        let mut chats: Vec<&Chat> = self.chats.iter().collect();
        let time = |chat: &Chat| self.list(&chat.id).last().map(|message| message.time);
        chats.sort_by_key(|chat| std::cmp::Reverse((chat.pinned, time(chat))));
        chats
    }

    /// A chat without messages shows only while it is open.
    pub fn is_empty(&self, chat: &Chat) -> bool {
        self.list(&chat.id).is_empty() && chat.draft.is_empty()
    }

    pub fn typing_names(&self, chat: &str) -> Vec<&'static str> {
        let people = self.typing.get(chat).into_iter().flatten();
        people.map(|id| first_name(id)).collect()
    }

    /// The second line below the name of a chat.
    pub fn describe(&self, chat: &Chat) -> String {
        let person = chat.members.first().and_then(|one| find_person(&one.id));
        match chat.kind {
            ChatKind::Group => format::count(chat.members.len() + 1, "member"),
            ChatKind::Channel => format::count(chat.subscribers.unwrap_or(1), "subscriber"),
            ChatKind::Saved => "Only you see these messages".into(),
            ChatKind::Person => match person {
                None => String::new(),
                Some(person) if person.online() => "online".into(),
                Some(person) => {
                    let now = self.now();
                    let seen = now - jiff::SignedDuration::from_mins(person.last_seen.into());
                    let time = format::time(seen, now, &self.options.time_zone);
                    format!("last seen {time}")
                }
            },
        }
    }

    /// The people who type, or the description of the chat.
    pub fn describe_now(&self, chat: &Chat) -> String {
        let typing = self.typing_names(&chat.id);
        match (typing.is_empty(), chat.kind) {
            (true, _) => self.describe(chat),
            (false, ChatKind::Person) => "typing…".into(),
            (false, _) => format!("{} typing…", typing.join(", ")),
        }
    }
}
