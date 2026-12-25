//! Photos, files, and voice messages of the user: copies in the data folder.

use std::{
    env, fs, io,
    path::{Path, PathBuf},
};

use gpui::SharedString;

pub fn data_folder() -> Option<PathBuf> {
    let home = || env::home_dir();
    let folder = if cfg!(windows) {
        env::var_os("LOCALAPPDATA").map(PathBuf::from)
    } else if cfg!(target_os = "macos") {
        home().map(|home| home.join("Library/Application Support"))
    } else {
        env::var_os("XDG_DATA_HOME")
            .map(PathBuf::from)
            .or_else(|| home().map(|home| home.join(".local/share")))
    };
    Some(folder?.join("cofob-messenger"))
}

/// A new path in the folder with the files. The name of the file stays readable.
fn free_path(folder: &Path, name: &str) -> io::Result<PathBuf> {
    let folder = folder.join("files");
    fs::create_dir_all(&folder)?;
    let name = Path::new(name)
        .file_name()
        .ok_or(io::ErrorKind::InvalidInput)?;
    let path = (0_u32..)
        .map(|number| folder.join(number.to_string()).join(name))
        .find(|path| !path.exists())
        .expect("a number is free");
    fs::create_dir_all(path.parent().expect("the path has a folder"))?;
    Ok(path)
}

fn source(path: &Path) -> SharedString {
    path.to_string_lossy().into_owned().into()
}

/// Copies a file and returns its path for a message.
pub fn copy_file(folder: &Path, from: &Path, name: &str) -> io::Result<SharedString> {
    let path = free_path(folder, name)?;
    fs::copy(from, &path)?;
    Ok(source(&path))
}

pub fn write_file(folder: &Path, name: &str, bytes: &[u8]) -> io::Result<SharedString> {
    let path = free_path(folder, name)?;
    fs::write(&path, bytes)?;
    Ok(source(&path))
}

pub fn remove_files(folder: &Path) {
    fs::remove_dir_all(folder.join("files")).ok();
}

/// The size of all files in bytes.
pub fn files_size(folder: &Path) -> u64 {
    fn size(folder: &Path) -> u64 {
        let Ok(entries) = fs::read_dir(folder) else {
            return 0;
        };
        entries
            .flatten()
            .map(|entry| match entry.metadata() {
                Ok(data) if data.is_dir() => size(&entry.path()),
                Ok(data) => data.len(),
                Err(_) => 0,
            })
            .sum()
    }
    size(&folder.join("files"))
}
