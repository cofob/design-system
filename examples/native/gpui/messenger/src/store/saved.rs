//! The state on the device: one JSON file.

use std::{
    collections::BTreeMap,
    fs, io,
    path::{Path, PathBuf},
};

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

/// What the device has at the start.
pub enum Found {
    Nothing,
    Saved(Box<Saved>),
    /// The file is damaged or from another version. It has this name now.
    Kept(PathBuf),
    /// The file is not readable and also not movable. The app must not replace it.
    Blocked(PathBuf),
}

pub fn read(folder: &Path) -> Found {
    let path = folder.join(FILE);
    let text = match fs::read(&path) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Found::Nothing,
        text => text.ok(),
    };
    let saved = text.and_then(|text| serde_json::from_slice(&text).ok());
    match saved.filter(|saved: &Saved| saved.version == VERSION) {
        Some(saved) => Found::Saved(Box::new(saved)),
        None => keep(folder).map_or(Found::Blocked(path), Found::Kept),
    }
}

/// The name for a file that was not readable. The first one has no number.
fn old(folder: &Path, number: u32) -> PathBuf {
    folder.join(match number {
        1 => "state.old.json".into(),
        _ => format!("state.old-{number}.json"),
    })
}

/// Gives the file another name and does not replace an older one.
fn keep(folder: &Path) -> io::Result<PathBuf> {
    let mut free = (1..1000).map(|number| old(folder, number));
    let path = free
        .find(|path| matches!(path.try_exists(), Ok(false)))
        .ok_or(io::ErrorKind::AlreadyExists)?;
    fs::rename(folder.join(FILE), &path)?;
    Ok(path)
}

/// The old file stays complete if the computer stops during the work.
pub fn write(folder: &Path, saved: &Saved) -> io::Result<()> {
    fs::create_dir_all(folder)?;
    let new = folder.join("state.new.json");
    fs::write(&new, serde_json::to_vec(saved)?)?;
    fs::rename(new, folder.join(FILE))
}

/// Removes the state, also the files that were not readable. Returns whether the place is free.
pub fn remove(folder: &Path) -> bool {
    for number in 1..1000 {
        if fs::remove_file(old(folder, number)).is_err() {
            break;
        }
    }
    let removed = fs::remove_file(folder.join(FILE));
    removed.is_ok() || matches!(folder.join(FILE).try_exists(), Ok(false))
}

pub fn size(folder: &Path) -> u64 {
    fs::metadata(folder.join(FILE)).map_or(0, |file| file.len())
}
