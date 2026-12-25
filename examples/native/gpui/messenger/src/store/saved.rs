//! The state on the device: one JSON file.

use std::{collections::BTreeMap, fs, io, path::Path};

use jiff::Timestamp;
use serde::{Deserialize, Serialize};

use crate::types::{Chat, Folder, Id, Message, Settings};

pub const VERSION: u32 = 1;
const FILE: &str = "state.json";

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Saved {
    pub version: u32,
    pub seeded_at: Timestamp,
    pub chats: Vec<Chat>,
    /// The new and changed messages. The long conversation of the first data is not in the file.
    pub changed: BTreeMap<Id, Vec<Message>>,
    pub removed: BTreeMap<Id, Vec<Id>>,
    pub folders: Vec<Folder>,
    pub settings: Settings,
    pub events: usize,
    pub last_chat: Id,
}

pub fn read(folder: &Path) -> Option<Saved> {
    let text = fs::read(folder.join(FILE)).ok()?;
    let saved: Saved = serde_json::from_slice(&text).ok()?;
    (saved.version == VERSION).then_some(saved)
}

/// The old file stays complete if the computer stops during the work.
pub fn write(folder: &Path, saved: &Saved) -> io::Result<()> {
    fs::create_dir_all(folder)?;
    let new = folder.join("state.new.json");
    fs::write(&new, serde_json::to_vec(saved)?)?;
    fs::rename(new, folder.join(FILE))
}

pub fn remove(folder: &Path) {
    fs::remove_file(folder.join(FILE)).ok();
}

pub fn size(folder: &Path) -> u64 {
    fs::metadata(folder.join(FILE)).map_or(0, |file| file.len())
}
