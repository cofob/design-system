//! The files: media in the program, texts in the data, and copies of the files of the user in the data folder.

use std::{
    borrow::Cow,
    env, fs, io,
    path::{Path, PathBuf},
};

use cofob_design_system::{Toast, Tone};
use gpui::{App, ImageSource, SharedString};

use super::Workspace;
use crate::{
    data::media,
    types::{FileKind, Id, StoredFile, YOU},
};

/// A larger text file has no preview.
const MAX_TEXT: u64 = 200_000;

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
    Some(folder?.join("cofob-workspace"))
}

fn kind_of(path: &Path) -> FileKind {
    let extension = path.extension().unwrap_or_default().to_ascii_lowercase();
    match extension.to_str().unwrap_or_default() {
        "bmp" | "gif" | "jpeg" | "jpg" | "png" | "svg" | "webp" => FileKind::Image,
        "m4v" | "mkv" | "mov" | "mp4" | "webm" => FileKind::Video,
        "aac" | "flac" | "m4a" | "mp3" | "ogg" | "opus" | "wav" => FileKind::Audio,
        "cast" => FileKind::Recording,
        _ => FileKind::Text,
    }
}

/// A new path in the folder. The name of the file stays readable.
fn free_path(folder: &Path, name: &std::ffi::OsStr) -> io::Result<PathBuf> {
    let path = (0_u32..)
        .map(|number| folder.join(number.to_string()).join(name))
        .find(|path| !path.exists())
        .expect("a number is free");
    fs::create_dir_all(path.parent().expect("the path has a folder"))?;
    Ok(path)
}

/// A copy of a file of the user, before it is in the data.
pub struct Copy {
    name: SharedString,
    kind: FileKind,
    size: u64,
    text: Option<SharedString>,
    path: PathBuf,
}

impl Copy {
    pub fn name(&self) -> SharedString {
        self.name.clone()
    }

    pub const fn kind(&self) -> FileKind {
        self.kind
    }
}

/// Copies a file into the folder. It runs in the background.
pub fn copy(folder: &Path, from: &Path) -> io::Result<Copy> {
    let name = from.file_name().ok_or(io::ErrorKind::InvalidInput)?;
    let path = free_path(folder, name)?;
    let size = fs::copy(from, &path)?;
    let kind = kind_of(from);
    let text = (kind == FileKind::Text && size <= MAX_TEXT)
        .then(|| fs::read_to_string(&path).ok())
        .flatten();
    Ok(Copy {
        name: name.to_string_lossy().into_owned().into(),
        kind,
        size,
        text: text.map(Into::into),
        path,
    })
}

pub fn remove(folder: &Path) {
    fs::remove_dir_all(folder).ok();
}

/// Removes the copies of deleted files. Any other file in the folder stays, because it can belong to data that the app
/// did not read.
pub fn clean(folder: &Path, deleted: &[PathBuf]) {
    for copy in deleted {
        let Some(parent) = copy.parent() else {
            continue;
        };
        if parent.parent() == Some(folder) && fs::remove_file(copy).is_ok() {
            // It stays if it has another file.
            fs::remove_dir(parent).ok();
        }
    }
}

/// The size of all files of a folder in bytes.
pub fn size(folder: &Path) -> u64 {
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

impl StoredFile {
    pub fn picture(&self) -> Option<ImageSource> {
        if self.kind != FileKind::Image {
            return None;
        }
        match &self.path {
            Some(path) => Some(path.clone().into()),
            None => media::picture(&self.id).map(Into::into),
        }
    }

    pub fn read(&self) -> io::Result<Cow<'static, [u8]>> {
        if let Some(path) = &self.path {
            return fs::read(path).map(Cow::Owned);
        }
        if let Some(text) = &self.text {
            return Ok(Cow::Owned(text.as_bytes().into()));
        }
        let content = media::content(&self.id).ok_or(io::ErrorKind::NotFound)?;
        Ok(Cow::Borrowed(content))
    }

    /// The other apps of the system need a file on the disk.
    fn on_disk(&self, folder: &Path) -> io::Result<PathBuf> {
        if let Some(path) = &self.path {
            return Ok(path.clone());
        }
        let folder = folder.join(self.id.as_ref());
        fs::create_dir_all(&folder)?;
        // A new name has no parts of a path.
        let name = self.name.replace(['/', '\\'], "-");
        let path = folder.join(name);
        fs::write(&path, self.read()?)?;
        Ok(path)
    }

    /// Opens the file in the app that the system has for it.
    pub fn open(&self, cx: &mut App) {
        let folder = Workspace::get(cx).files_folder();
        match self.on_disk(&folder) {
            Ok(path) => cx.open_with_system(&path),
            Err(error) => show_error("The file did not open", &error, cx),
        }
    }

    /// Asks for a place and writes the file there.
    pub fn save_copy(&self, cx: &mut App) {
        let folder = env::home_dir().unwrap_or_default();
        let downloads = folder.join("Downloads");
        let folder = if downloads.is_dir() {
            downloads
        } else {
            folder
        };
        let path = cx.prompt_for_new_path(&folder, Some(&self.name));
        let file = self.clone();
        cx.spawn(async move |cx| {
            let Ok(Ok(Some(path))) = path.await else {
                return;
            };
            let written = cx
                .background_executor()
                .spawn(async move { fs::write(path, file.read()?) })
                .await;
            if let Err(error) = written {
                cx.update(|cx| show_error("The copy was not saved", &error, cx));
            }
        })
        .detach();
    }
}

fn show_error(title: &'static str, error: &io::Error, cx: &mut App) {
    let toast = Toast::new(title).description(error.to_string());
    Workspace::toast(toast.tone(Tone::Danger), cx);
}

impl Workspace {
    /// The copies of the files of the user.
    pub fn files_folder(&self) -> PathBuf {
        let folder = self.options.folder.clone();
        let folder = folder.unwrap_or_else(|| env::temp_dir().join("cofob-workspace"));
        folder.join("files")
    }

    pub fn file(&self, id: &str) -> Option<&StoredFile> {
        self.data.files.iter().find(|file| file.id == id)
    }

    /// The files, the newest first.
    pub fn latest_files(&self) -> Vec<&StoredFile> {
        let mut files: Vec<&StoredFile> = self.data.files.iter().collect();
        files.sort_by_key(|file| std::cmp::Reverse(file.at));
        files
    }

    pub fn add_file(&mut self, copy: Copy) -> Id {
        let id = self.create_id();
        let file = StoredFile {
            id: id.clone(),
            name: copy.name,
            kind: copy.kind,
            size: copy.size,
            author: YOU.into(),
            at: self.now(),
            text: copy.text,
            path: Some(copy.path),
        };
        self.data.files.insert(0, file);
        id
    }

    pub fn rename_file(&mut self, id: &str, name: SharedString) {
        if let Some(file) = self.data.files.iter_mut().find(|file| file.id == id) {
            file.name = name;
        }
    }

    /// The copy stays on the disk, so that the file can come back.
    pub fn delete_file(id: &str, cx: &mut App) {
        Self::change(cx, |workspace, cx| {
            let files = &mut workspace.data.files;
            let Some(index) = files.iter().position(|file| file.id == id) else {
                return;
            };
            let file = files.remove(index);
            workspace.data.deleted.extend(file.path.clone());
            workspace.show_deleted(
                "File deleted",
                move |workspace| {
                    let data = &mut workspace.data;
                    data.deleted.retain(|path| Some(path) != file.path.as_ref());
                    data.files.insert(index.min(data.files.len()), file);
                },
                cx,
            );
        });
    }
}
