//! The data of the messenger. The device saves the same structures.

use std::collections::BTreeMap;

use gpui::SharedString;
use jiff::Timestamp;
use serde::{Deserialize, Serialize};

/// The identifier of a chat, a message, a person, or a folder.
pub type Id = SharedString;

pub struct Person {
    pub id: &'static str,
    pub name: &'static str,
    /// The word after @ in a message.
    pub username: &'static str,
    pub phone: &'static str,
    pub about: &'static str,
    /// Minutes since the person was here. Zero means online.
    pub last_seen: u32,
}

impl Person {
    pub fn online(&self) -> bool {
        self.last_seen == 0
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ChatKind {
    #[default]
    Person,
    Group,
    Channel,
    Saved,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    Owner,
    Admin,
    Member,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Member {
    pub id: Id,
    pub role: Role,
}

impl Member {
    pub fn new(id: Id) -> Self {
        Self {
            id,
            role: Role::Member,
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Chat {
    pub id: Id,
    pub kind: ChatKind,
    pub title: SharedString,
    pub about: Option<SharedString>,
    /// Without a picture, the avatar shows the first letters.
    pub image: Option<SharedString>,
    /// The people of a group, without the user. The chat with a person has one.
    pub members: Vec<Member>,
    pub subscribers: Option<usize>,
    pub pinned: bool,
    pub muted: bool,
    pub archived: bool,
    /// Messages after this time are new.
    pub read_time: Timestamp,
    pub marked_unread: bool,
    pub draft: SharedString,
    /// The message that the next message answers. It stays with the draft.
    pub reply_to: Option<Id>,
    pub pinned_messages: Vec<Id>,
}

impl Chat {
    /// Only the owner writes in a channel.
    pub fn can_write(&self) -> bool {
        self.kind != ChatKind::Channel
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Photo {
    /// A file of the application such as `media/lake.webp`, or the path of a saved file.
    pub src: SharedString,
    pub width: u32,
    pub height: u32,
    pub alt: SharedString,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Video {
    pub src: SharedString,
    pub label: SharedString,
    /// In seconds. Zero is not known.
    pub duration: f32,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct FileItem {
    pub id: Id,
    pub name: SharedString,
    pub size: u64,
    /// The files of the first data have only a name.
    pub src: Option<SharedString>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Voice {
    /// `voice:` and a number for the first data, or the path of a recording.
    pub src: SharedString,
    /// In seconds.
    pub duration: f32,
    /// The levels from 0 to 1.
    #[serde(default)]
    pub waveform: Vec<f32>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Answer {
    pub id: Id,
    pub label: SharedString,
    /// The votes of the other people.
    pub votes: usize,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Poll {
    pub question: SharedString,
    pub options: Vec<Answer>,
    pub multiple: bool,
    pub closed: bool,
    /// The answers of the user.
    pub vote: Vec<Id>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Link {
    pub href: SharedString,
    pub title: SharedString,
    pub description: SharedString,
    pub site: SharedString,
    pub image: Option<SharedString>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Place {
    pub name: SharedString,
    pub address: SharedString,
}

/// What a message shows. Most messages have only a text.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Content {
    /// Markdown.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<SharedString>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub photos: Vec<Photo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub video: Option<Video>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub files: Vec<FileItem>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub voice: Option<Voice>,
    /// The identifier of a sticker in `data::stickers`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sticker: Option<Id>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub poll: Option<Poll>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub link: Option<Link>,
    /// The identifier of a person.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub contact: Option<Id>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub place: Option<Place>,
}

impl Content {
    pub fn text(text: impl Into<SharedString>) -> Self {
        Self {
            text: Some(text.into()),
            ..Self::default()
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Sending,
    Sent,
    Read,
    Failed,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Message {
    pub id: Id,
    /// A person, or `channel`.
    pub author: Id,
    #[serde(default)]
    pub time: Timestamp,
    #[serde(flatten)]
    pub content: Content,
    /// A message of the same chat.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reply_to: Option<Id>,
    /// The name of the first author.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub forwarded_from: Option<SharedString>,
    /// The text is a line in the middle, such as "Ada created the group".
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub event: bool,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub edited: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub status: Option<Status>,
    /// The people for each emoji, in the order of the row.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub reactions: Vec<(SharedString, Vec<Id>)>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Folder {
    pub id: Id,
    pub name: SharedString,
    pub chats: Vec<Id>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    /// Notifications of the system.
    pub notify: bool,
    /// People answer, write, and read.
    pub activity: bool,
    pub stickers: bool,
    pub color_mode: Mode,
    pub density: Space,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            notify: false,
            activity: true,
            stickers: true,
            color_mode: Mode::System,
            density: Space::Comfortable,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    Light,
    Dark,
    System,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Space {
    Comfortable,
    Compact,
    Dense,
}

pub type Typing = BTreeMap<Id, Vec<Id>>;
