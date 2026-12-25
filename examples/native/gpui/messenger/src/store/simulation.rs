//! The other people. They read, type, answer, and react. The same steps always have the same result.

use std::time::Duration;

use gpui::{Context, SystemNotification};

use super::Messenger;
use crate::{
    data::people::{ME, find_person},
    format::{author_name, summarize},
    types::{ChatKind, Content, Id, Message, Photo, Status},
};

const QUESTION: [&str; 3] = [
    "Yes, that works for me.",
    "I am not sure. I will look and write to you.",
    "Tomorrow after ten is better.",
];
const TEXT: [&str; 5] = [
    "Good.",
    "Thanks, I have it.",
    "Fine for me.",
    "I will do that today.",
    "Let us do it like that.",
];

fn answer(content: &Content, count: usize) -> &'static str {
    let list: &[&str] = if !content.photos.is_empty() {
        &["Nice light. Where is that?", "I like the first one."]
    } else if !content.files.is_empty() {
        &["Thanks. I will read it this evening."]
    } else if content.voice.is_some() {
        &["I am in a meeting. I will listen to it later."]
    } else if content.place.is_some() {
        &["I know this place. See you there."]
    } else if content.poll.is_some() {
        &["I voted."]
    } else if content.sticker.is_some() {
        &["😄"]
    } else if content.text.as_ref().is_some_and(|text| text.contains('?')) {
        &QUESTION
    } else {
        &TEXT
    };
    list[count % list.len()]
}

enum Event {
    Type(&'static str, &'static str, &'static str),
    /// A picture of the coast.
    Photo(&'static str, &'static str, &'static str),
    Receive(&'static str, &'static str),
    React(&'static str, &'static str, &'static str, &'static str),
}

/// Messages that come without a message of the user, and the seconds before each one. The list ends, so the app
/// becomes quiet.
const EVENTS: [(u64, Event); 8] = [
    (
        8,
        Event::Type("mei", "mei", "And the adapter, if you have it."),
    ),
    (14, Event::Type("ridge", "tomas", "I bring coffee for all.")),
    (16, Event::React("ridge", "r19", "👍", "ada")),
    (
        22,
        Event::Type(
            "frontend",
            "sam",
            "The release is out. The notes are in the channel.",
        ),
    ),
    (
        12,
        Event::Receive("releases", "**5.3**\n\n- The date field accepts a range"),
    ),
    (25, Event::Photo("ada", "ada", "And now it is sunny.")),
    (
        30,
        Event::Type("ridge", "mei", "Then I am at the station at 7:30."),
    ),
    (
        20,
        Event::Receive("trails", "**High pass:** open again. Ice in the morning."),
    ),
];

impl Messenger {
    /// Like `after`, but only if the other people are active.
    fn schedule(
        &mut self,
        key: String,
        milliseconds: u64,
        cx: &mut Context<Self>,
        task: impl FnOnce(&mut Self, &mut Context<Self>) + 'static,
    ) {
        let delay = Duration::from_millis(milliseconds);
        self.after(key, delay, cx, |this, cx| {
            if this.settings.activity {
                task(this, cx);
            }
        });
    }

    fn set_typing(&mut self, chat: &Id, person: &Id, active: bool, cx: &mut Context<Self>) {
        let people = self.typing.entry(chat.clone()).or_default();
        people.retain(|known| known != person);
        if active {
            people.push(person.clone());
        }
        cx.notify();
    }

    fn notify_person(&mut self, chat_id: &Id, id: &Id, cx: &mut Context<Self>) {
        let (Some(chat), Some(message)) = (self.chat(chat_id), self.message(chat_id, id)) else {
            return;
        };
        if chat.muted || !self.settings.notify || self.active {
            return;
        }
        let text = summarize(message);
        let body = match chat.kind {
            ChatKind::Group => format!("{}: {text}", author_name(chat, message)),
            _ => text,
        };
        cx.show_system_notification(SystemNotification {
            tag: chat_id.clone(),
            title: chat.title.clone(),
            body: body.into(),
            actions: Vec::new(),
        });
        self.notified.insert(chat_id.clone(), id.clone());
    }

    /// Opens the message of a notification.
    pub fn open_notification(&mut self, chat: &str, cx: &mut Context<Self>) {
        match self.notified.remove(chat) {
            Some(message) => self.open_message(chat, &message, cx),
            None => self.open_chat(chat, cx),
        }
    }

    fn receive(
        &mut self,
        chat: &Id,
        author: &str,
        content: Content,
        reply_to: Option<Id>,
        cx: &mut Context<Self>,
    ) {
        if self.chat(chat).is_some() {
            let id = self.add_message(chat, author, content, cx, |message| {
                message.reply_to = reply_to;
            });
            self.notify_person(chat, &id, cx);
        }
    }

    /// The person types for a moment, and then the message arrives.
    fn write(
        &mut self,
        chat: &Id,
        author: &Id,
        content: Content,
        reply_to: Option<Id>,
        cx: &mut Context<Self>,
    ) {
        self.set_typing(chat, author, true, cx);
        let length = content.text.as_ref().map_or(0, |text| text.chars().count());
        let delay = Duration::from_millis(1200 + length as u64 * 25);
        let (chat, author) = (chat.clone(), author.clone());
        let key = self.create_id("write").to_string();
        self.after(key, delay, cx, move |this, cx| {
            this.set_typing(&chat, &author, false, cx);
            this.receive(&chat, &author, content, reply_to, cx);
        });
    }

    /// Runs after a message of the user was sent.
    pub(super) fn respond(&mut self, chat_id: &Id, id: &Id, cx: &mut Context<Self>) {
        let (Some(chat), Some(message)) = (self.chat(chat_id), self.message(chat_id, id)) else {
            return;
        };
        let online = chat.members.iter().filter_map(|member| {
            let person = find_person(&member.id)?;
            person.online().then_some((member.id.clone(), person))
        });
        let active: Vec<_> = online.collect();
        if active.is_empty() {
            return;
        }
        let count = own_messages(self.list(chat_id));
        let text = message.content.text.clone().unwrap_or_default();
        let named = active
            .iter()
            .find(|(_, person)| text.contains(&format!("@{}", person.username)));
        let person = named.unwrap_or(&active[count % active.len()]).0.clone();
        let content = Content::text(answer(&message.content, count));
        let has_poll = message.content.poll.is_some();
        let reply_to = (chat.kind == ChatKind::Group).then(|| id.clone());

        let chat = chat_id.clone();
        self.schedule(format!("read {chat}"), 900, cx, {
            let chat = chat.clone();
            move |this, cx| this.read_by_others(&chat, cx)
        });
        if has_poll {
            let (chat, id) = (chat.clone(), id.clone());
            self.schedule(format!("vote {id}"), 1600, cx, move |this, cx| {
                this.update_message(&chat, &id, cx, |message| {
                    if let Some(poll) = &mut message.content.poll {
                        let index = count % poll.options.len();
                        poll.options[index].votes += 1;
                    }
                });
            });
        }
        if count.is_multiple_of(3) {
            let (chat, id, person) = (chat.clone(), id.clone(), person.clone());
            self.schedule(format!("react {id}"), 1800, cx, move |this, cx| {
                this.toggle_reaction(&chat, &id, "👍", &person, cx);
            });
        }
        self.schedule(format!("answer {chat}"), 2200, cx, move |this, cx| {
            this.write(&chat, &person, content, reply_to, cx);
        });
    }

    fn read_by_others(&mut self, chat: &Id, cx: &mut Context<Self>) {
        let last = self.list(chat).iter().rev().take(20);
        let sent: Vec<Id> = last
            .filter(|message| message.author == ME && message.status == Some(Status::Sent))
            .map(|message| message.id.clone())
            .collect();
        for id in sent {
            self.update_message(chat, &id, cx, |message| {
                message.status = Some(Status::Read);
            });
        }
    }

    pub(super) fn start_events(&mut self, cx: &mut Context<Self>) {
        let Some((seconds, _)) = EVENTS.get(self.events) else {
            return;
        };
        let delay = Duration::from_secs(*seconds);
        self.after("event".into(), delay, cx, |this, cx| {
            if this.settings.activity {
                this.run_event(&EVENTS[this.events].1, cx);
                this.events += 1;
                this.changed(cx);
            }
            this.start_events(cx);
        });
    }

    fn run_event(&mut self, event: &Event, cx: &mut Context<Self>) {
        match *event {
            Event::Type(chat, author, text) => {
                self.write(&chat.into(), &author.into(), Content::text(text), None, cx);
            }
            Event::Photo(chat, author, text) => {
                let coast = Photo {
                    src: "media/coast.webp".into(),
                    width: 1200,
                    height: 800,
                    alt: "Calm bay with green hills".into(),
                };
                let content = Content {
                    photos: vec![coast],
                    ..Content::text(text)
                };
                self.write(&chat.into(), &author.into(), content, None, cx);
            }
            Event::Receive(chat, text) => {
                self.receive(&chat.into(), "channel", Content::text(text), None, cx);
            }
            Event::React(chat, message, emoji, person) => {
                self.toggle_reaction(chat, message, emoji, person, cx);
            }
        }
    }
}

fn own_messages(list: &[std::rc::Rc<Message>]) -> usize {
    list.iter().filter(|message| message.author == ME).count()
}
