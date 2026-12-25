use std::collections::BTreeMap;

use jiff::{SignedDuration, Timestamp, ToSpan as _, tz::TimeZone};
use serde::Deserialize;

use super::{long_chat::long_chat, people::ME, voice::levels};
use crate::types::{Chat, Folder, Id, Message, Status};

#[derive(Deserialize)]
struct SeedFile {
    chats: Vec<SeedChat>,
    conversations: BTreeMap<Id, Vec<Line>>,
    folders: Vec<Folder>,
}

#[derive(Deserialize)]
struct SeedChat {
    /// The number of new messages at the end.
    #[serde(default)]
    unread: usize,
    #[serde(flatten)]
    chat: Chat,
}

#[derive(Deserialize)]
struct Line {
    when: When,
    #[serde(flatten)]
    message: Message,
}

#[derive(Deserialize)]
#[serde(untagged)]
enum When {
    /// Before now.
    Minutes { minutes: i64 },
    /// A number of days before today, and the time.
    Day { day: i64, time: String },
}

impl When {
    fn time(&self, now: Timestamp, zone: &TimeZone) -> Timestamp {
        match self {
            Self::Minutes { minutes } => now - SignedDuration::from_mins(*minutes),
            Self::Day { day, time } => {
                let (hours, minutes) = time.split_once(':').unwrap_or((time, "0"));
                let number = |text: &str| text.parse().unwrap_or(0);
                let date = now.to_zoned_datetime(zone.clone()).date() - day.days();
                date.at(number(hours), number(minutes), 0, 0)
                    .to_zoned_datetime(zone.clone())
                    .map_or(now, |time| time.timestamp())
            }
        }
    }
}

pub struct Seed {
    pub chats: Vec<Chat>,
    pub messages: BTreeMap<Id, Vec<Message>>,
    pub folders: Vec<Folder>,
}

/// The same chats for each start time.
pub fn seed(now: Timestamp, zone: &TimeZone) -> Seed {
    let file: SeedFile =
        serde_json::from_str(include_str!("seed.json")).expect("the first data is valid");
    let mut messages: BTreeMap<Id, Vec<Message>> = file
        .conversations
        .into_iter()
        .map(|(id, lines)| (id, conversation(lines, now, zone)))
        .collect();
    messages.insert("frontend".into(), long_chat(now));
    let chats = file.chats.into_iter().map(|SeedChat { unread, mut chat }| {
        let read = messages
            .get(&chat.id)
            .and_then(|list| list.iter().rev().nth(unread));
        chat.read_time = read.map_or(now, |message| message.time);
        chat
    });
    Seed {
        chats: chats.collect(),
        messages,
        folders: file.folders,
    }
}

fn conversation(lines: Vec<Line>, now: Timestamp, zone: &TimeZone) -> Vec<Message> {
    let mut time = Timestamp::UNIX_EPOCH;
    let messages = lines.into_iter().map(|Line { when, mut message }| {
        // Shortly after midnight, "yesterday evening" can be later than "some hours ago".
        time = when
            .time(now, zone)
            .max(time + SignedDuration::from_mins(1));
        message.time = time;
        if message.author == ME {
            message.status = Some(if message.id == "j2" {
                Status::Sent
            } else {
                Status::Read
            });
        }
        if let Some(voice) = &mut message.content.voice {
            voice.waveform = levels(&voice.src);
        }
        message
    });
    messages.collect()
}
