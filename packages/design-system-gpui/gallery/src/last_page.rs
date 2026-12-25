//! The page that was open when the gallery closed.

use std::{env, fs, path::PathBuf};

fn file() -> Option<PathBuf> {
    let home = || env::var_os("HOME").map(PathBuf::from);
    let folder = if cfg!(windows) {
        env::var_os("LOCALAPPDATA").map(PathBuf::from)
    } else if cfg!(target_os = "macos") {
        home().map(|home| home.join("Library/Application Support"))
    } else {
        env::var_os("XDG_STATE_HOME")
            .map(PathBuf::from)
            .or_else(|| home().map(|home| home.join(".local/state")))
    };
    Some(folder?.join("cofob-design-system-gallery/page"))
}

pub fn read() -> Option<String> {
    fs::read_to_string(file()?).ok()
}

/// Without a place to write, the gallery opens at the start.
pub fn write(id: &str) {
    if let Some(file) = file() {
        let folder = file.parent().expect("the file is in a folder");
        fs::create_dir_all(folder)
            .and_then(|()| fs::write(&file, id))
            .ok();
    }
}
