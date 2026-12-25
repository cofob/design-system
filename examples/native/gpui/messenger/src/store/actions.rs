//! What the user does with chats and messages.

use std::{rc::Rc, time::Duration};

use gpui::{Context, SharedString};
use jiff::SignedDuration;

use super::{Dialog, Messenger, Target};
use crate::{
    data::people::{ME, first_name, person_name},
    format::author_name,
    types::{Chat, ChatKind, Content, Folder, Id, Member, Message, Status},
};

/// The removed messages of a chat, for the button "Undo".
#[derive(Clone)]
pub struct Deleted {
    chat: Id,
    messages: Vec<Rc<Message>>,
}

/// A removed chat, for the button "Undo".
#[derive(Clone)]
pub struct DeletedChat {
    chat: Chat,
    messages: Vec<Rc<Message>>,
    folders: Vec<Folder>,
}

impl Messenger {
    pub fn update_chat(
        &mut self,
        id: &str,
        cx: &mut Context<Self>,
        change: impl FnOnce(&mut Chat),
    ) {
        if let Some(chat) = self.chats.iter_mut().find(|chat| chat.id == id) {
            change(chat);
            self.changed(cx);
        }
    }

    pub(super) fn update_message(
        &mut self,
        chat: &str,
        id: &str,
        cx: &mut Context<Self>,
        change: impl FnOnce(&mut Message),
    ) {
        let list = self.messages.get_mut(chat);
        let message = list.and_then(|list| list.iter_mut().find(|message| message.id == id));
        if let Some(message) = message {
            change(Rc::make_mut(message));
            self.changed(cx);
        }
    }

    /// Adds a message at the end and returns its identifier.
    pub(super) fn add_message(
        &mut self,
        chat: &Id,
        author: &str,
        content: Content,
        cx: &mut Context<Self>,
        change: impl FnOnce(&mut Message),
    ) -> Id {
        let id = self.create_id("message");
        // Two messages of the same moment keep their order.
        let last = self.list(chat).last().map(|message| message.time);
        let next = last.map(|time| time + SignedDuration::from_millis(1));
        let mut message = Message {
            id: id.clone(),
            author: SharedString::new(author),
            time: next.map_or(self.now(), |next| next.max(self.now())),
            content,
            reply_to: None,
            forwarded_from: None,
            event: false,
            edited: false,
            status: None,
            reactions: Vec::new(),
        };
        change(&mut message);
        let list = self.messages.entry(chat.clone()).or_default();
        list.push(Rc::new(message));
        self.changed(cx);
        id
    }

    fn add_event(&mut self, chat: &Id, text: String, cx: &mut Context<Self>) {
        self.add_message(chat, ME, Content::text(text), cx, |message| {
            message.event = true;
        });
    }

    fn deliver(&mut self, chat: &Id, id: &Id, cx: &mut Context<Self>) {
        let (chat, id) = (chat.clone(), id.clone());
        let delay = Duration::from_millis(600);
        self.after(format!("deliver {id}"), delay, cx, move |this, cx| {
            this.update_message(&chat, &id, cx, |message| {
                message.status = Some(Status::Sent);
            });
            this.respond(&chat, &id, cx);
        });
    }

    pub fn send(&mut self, chat: &Id, content: Content, cx: &mut Context<Self>) {
        self.send_from(chat, content, None, cx);
    }

    fn send_from(
        &mut self,
        chat_id: &Id,
        content: Content,
        forwarded_from: Option<SharedString>,
        cx: &mut Context<Self>,
    ) {
        let Some(chat) = self.chat(chat_id) else {
            return;
        };
        let reply_to = chat.reply_to.clone();
        let id = self.add_message(chat_id, ME, content, cx, |message| {
            message.status = Some(Status::Sending);
            message.reply_to = reply_to;
            message.forwarded_from = forwarded_from;
        });
        let time = self.message(chat_id, &id).map(|message| message.time);
        self.update_chat(chat_id, cx, |chat| {
            chat.draft = SharedString::default();
            chat.reply_to = None;
            chat.read_time = time.unwrap_or(chat.read_time);
            chat.archived = false;
        });
        self.deliver(chat_id, &id, cx);
    }

    pub fn retry(&mut self, chat: &Id, id: &Id, cx: &mut Context<Self>) {
        self.update_message(chat, id, cx, |message| {
            message.status = Some(Status::Sending);
        });
        self.deliver(chat, id, cx);
    }

    pub fn edit(&mut self, chat: &Id, id: &Id, text: SharedString, cx: &mut Context<Self>) {
        let known = self.message(chat, id);
        if known.is_some_and(|message| message.content.text.as_ref() != Some(&text)) {
            self.update_message(chat, id, cx, |message| {
                message.content.text = Some(text);
                message.edited = true;
            });
        }
    }

    pub fn delete_messages(&mut self, chat: &Id, ids: &[Id], cx: &mut Context<Self>) -> Deleted {
        let list = self.messages.entry(chat.clone()).or_default();
        let (messages, rest) = std::mem::take(list)
            .into_iter()
            .partition(|message| ids.contains(&message.id));
        *list = rest;
        self.changed(cx);
        Deleted {
            chat: chat.clone(),
            messages,
        }
    }

    pub fn restore_messages(&mut self, deleted: Deleted, cx: &mut Context<Self>) {
        let list = self.messages.entry(deleted.chat).or_default();
        list.extend(deleted.messages);
        list.sort_by_key(|message| message.time);
        self.changed(cx);
    }

    pub fn forward(&mut self, from: &Id, ids: &[Id], to: &Id, cx: &mut Context<Self>) {
        let Some(chat) = self.chat(from) else { return };
        let messages: Vec<_> = self
            .list(from)
            .iter()
            .filter(|message| ids.contains(&message.id))
            .map(|message| {
                let mut content = message.content.clone();
                if let Some(poll) = &mut content.poll {
                    poll.vote.clear();
                }
                let author = message.forwarded_from.clone();
                (
                    content,
                    author.unwrap_or_else(|| author_name(chat, message)),
                )
            })
            .collect();
        for (content, author) in messages {
            self.send_from(to, content, Some(author), cx);
        }
    }

    /// Adds the reaction of a person, or removes it.
    pub fn toggle_reaction(
        &mut self,
        chat: &str,
        id: &str,
        emoji: &str,
        person: &str,
        cx: &mut Context<Self>,
    ) {
        self.update_message(chat, id, cx, |message| {
            let reactions = &mut message.reactions;
            // A known emoji keeps its place in the row.
            let index = reactions.iter().position(|(known, _)| known == emoji);
            let index = index.unwrap_or_else(|| {
                reactions.push((SharedString::new(emoji), Vec::new()));
                reactions.len() - 1
            });
            let people = &mut reactions[index].1;
            match people.iter().position(|known| known == person) {
                Some(place) => {
                    people.remove(place);
                }
                None => people.push(SharedString::new(person)),
            }
            if people.is_empty() {
                reactions.remove(index);
            }
        });
    }

    pub fn toggle_pin(&mut self, chat: &str, id: &Id, cx: &mut Context<Self>) {
        self.update_chat(chat, cx, |chat| toggle(&mut chat.pinned_messages, id));
    }

    pub fn vote(&mut self, chat: &str, id: &str, votes: Vec<Id>, cx: &mut Context<Self>) {
        self.update_message(chat, id, cx, |message| {
            if let Some(poll) = &mut message.content.poll {
                poll.vote = votes;
            }
        });
    }

    pub fn mark_read(&mut self, id: &str, cx: &mut Context<Self>) {
        let last = self.list(id).last().map(|message| message.time);
        let Some(chat) = self.chat(id) else { return };
        let time = last.map_or(chat.read_time, |last| last.max(chat.read_time));
        if time > chat.read_time || chat.marked_unread {
            self.update_chat(id, cx, |chat| {
                chat.read_time = time;
                chat.marked_unread = false;
            });
        }
    }

    pub fn open_chat(&mut self, id: &str, cx: &mut Context<Self>) {
        if self.chat(id).is_some() {
            self.open = Some(SharedString::new(id));
            self.last_chat = SharedString::new(id);
            self.target = None;
            self.changed(cx);
        }
    }

    /// Opens a chat and shows a message of it.
    pub fn open_message(&mut self, chat: &str, message: &str, cx: &mut Context<Self>) {
        self.open_chat(chat, cx);
        self.next_id += 1;
        self.target = Some(Target {
            message: SharedString::new(message),
            request: self.next_id,
        });
    }

    /// Goes to the list of chats.
    pub fn close_chat(&mut self, cx: &mut Context<Self>) {
        self.open = None;
        self.target = None;
        cx.notify();
    }

    /// Opens the chat of a person. It is new if the user deleted it.
    pub fn open_person(&mut self, id: &Id, cx: &mut Context<Self>) {
        if id == ME {
            self.open_chat("saved", cx);
            return;
        }
        if self.chat(id).is_none() {
            let members = vec![Member::new(id.clone())];
            self.add_chat(id, ChatKind::Person, person_name(id).into(), members);
        }
        self.open_chat(id, cx);
    }

    fn add_chat(&mut self, id: &Id, kind: ChatKind, title: SharedString, members: Vec<Member>) {
        self.chats.push(Chat {
            id: id.clone(),
            kind,
            title,
            members,
            read_time: self.now(),
            ..Chat::default()
        });
    }

    pub fn create_group(&mut self, title: SharedString, members: &[Id], cx: &mut Context<Self>) {
        let id = self.create_id("group");
        let members = members.iter().cloned().map(Member::new).collect();
        self.add_chat(&id, ChatKind::Group, title, members);
        self.add_event(&id, "You created the group".into(), cx);
        self.open_chat(&id, cx);
    }

    pub fn remove_member(&mut self, chat: &Id, id: &Id, cx: &mut Context<Self>) {
        self.update_chat(chat, cx, |chat| {
            chat.members.retain(|member| member.id != *id);
        });
        self.add_event(chat, format!("You removed {}", first_name(id)), cx);
    }

    pub fn add_members(&mut self, chat: &Id, ids: &[Id], cx: &mut Context<Self>) {
        self.update_chat(chat, cx, |chat| {
            chat.members.extend(ids.iter().cloned().map(Member::new));
        });
        let names: Vec<_> = ids.iter().map(|id| first_name(id)).collect();
        self.add_event(chat, format!("You added {}", names.join(", ")), cx);
    }

    pub fn delete_chat(&mut self, id: &Id, cx: &mut Context<Self>) -> Option<DeletedChat> {
        let index = self.chats.iter().position(|chat| chat.id == *id)?;
        if self.open.as_ref() == Some(id) {
            self.close_chat(cx);
        }
        let list = self.messages.get_mut(id).map(std::mem::take);
        let deleted = DeletedChat {
            chat: self.chats.remove(index),
            messages: list.unwrap_or_default(),
            folders: self.folders.clone(),
        };
        self.changed(cx);
        Some(deleted)
    }

    pub fn restore_chat(&mut self, deleted: DeletedChat, cx: &mut Context<Self>) {
        self.messages
            .insert(deleted.chat.id.clone(), deleted.messages);
        self.chats.push(deleted.chat);
        self.folders = deleted.folders;
        self.changed(cx);
    }

    pub fn toggle_folder(&mut self, folder: &str, chat: &Id, cx: &mut Context<Self>) {
        if let Some(folder) = self.folders.iter_mut().find(|item| item.id == folder) {
            toggle(&mut folder.chats, chat);
            self.changed(cx);
        }
    }

    pub fn add_folder(&mut self, name: SharedString, cx: &mut Context<Self>) {
        let id = self.create_id("folder");
        self.folders.push(Folder {
            id,
            name,
            chats: Vec::new(),
        });
        self.changed(cx);
    }

    pub fn remove_folder(&mut self, id: &str, cx: &mut Context<Self>) {
        self.folders.retain(|folder| folder.id != id);
        self.changed(cx);
    }

    pub fn open_dialog(&mut self, dialog: Dialog, cx: &mut Context<Self>) {
        self.dialog = Some(dialog);
        cx.notify();
    }

    pub fn close_dialog(&mut self, cx: &mut Context<Self>) {
        self.dialog = None;
        cx.notify();
    }
}

/// Adds the item, or removes it.
fn toggle(list: &mut Vec<Id>, id: &Id) {
    match list.iter().position(|known| known == id) {
        Some(index) => {
            list.remove(index);
        }
        None => list.push(id.clone()),
    }
}
