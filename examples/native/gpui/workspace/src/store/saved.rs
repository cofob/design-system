//! The data on the device: one JSON file.

use std::{fs, io, path::Path};

use serde::{Deserialize, Serialize};

use crate::{data::Data, types::Settings};

const VERSION: u32 = 1;
const FILE: &str = "workspace.json";

#[derive(Serialize, Deserialize)]
pub struct Saved {
    version: u32,
    #[serde(flatten)]
    pub data: Data,
    pub settings: Settings,
}

impl Saved {
    pub fn new(data: Data, settings: Settings) -> Self {
        Self {
            version: VERSION,
            data,
            settings,
        }
    }
}

pub fn read(folder: &Path) -> Option<Saved> {
    let text = fs::read(folder.join(FILE)).ok()?;
    let saved: Saved = serde_json::from_slice(&text).ok()?;
    (saved.version == VERSION && !saved.data.people.is_empty()).then_some(saved)
}

/// The old file stays complete if the computer stops during the work.
pub fn write(folder: &Path, saved: &Saved) -> io::Result<()> {
    fs::create_dir_all(folder)?;
    let new = folder.join("workspace.new.json");
    fs::write(&new, serde_json::to_vec(saved)?)?;
    fs::rename(new, folder.join(FILE))
}

pub fn size(folder: &Path) -> u64 {
    fs::metadata(folder.join(FILE)).map_or(0, |file| file.len())
}
