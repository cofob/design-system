//! Files in the composer, before the message is sent.

use std::{
    fs, io,
    path::{Path, PathBuf},
};

use cofob_design_system::MessageFile;
use gpui::{Image, ImageSource, SharedString};
use image::ImageReader;

use crate::{
    store::files,
    types::{Content, FileItem, Photo, Video},
};

/// The limit for a file in bytes.
const MAX_SIZE: u64 = 25_000_000;

#[derive(Clone)]
enum Source {
    File(PathBuf),
    /// From the clipboard.
    Image(std::sync::Arc<Image>),
}

#[derive(Clone)]
pub struct Upload {
    pub id: SharedString,
    pub name: SharedString,
    pub size: u64,
    source: Source,
}

impl Upload {
    /// The result is an error if the file is too large, and empty if it is not a file.
    pub fn new(id: usize, file: MessageFile) -> Result<Option<Self>, ()> {
        let (name, size, source) = match file {
            MessageFile::Path(path) => {
                let Ok(data) = fs::metadata(&path) else {
                    return Ok(None);
                };
                let Some(name) = path.file_name().filter(|_| data.is_file()) else {
                    return Ok(None);
                };
                let name = name.to_string_lossy().into_owned();
                (name, data.len(), Source::File(path))
            }
            MessageFile::Image(image) => {
                let name = format!("image.{}", image.format.extension());
                let size = image.bytes.len() as u64;
                (name, size, Source::Image(image.into()))
            }
        };
        if size > MAX_SIZE {
            return Err(());
        }
        Ok(Some(Self {
            id: format!("upload-{id}").into(),
            name: name.into(),
            size,
            source,
        }))
    }

    pub fn thumbnail(&self) -> Option<ImageSource> {
        match &self.source {
            Source::File(path) => is_picture(path).then(|| path.clone().into()),
            Source::Image(image) => Some(image.clone().into()),
        }
    }

    fn save(&self, folder: &Path) -> io::Result<SharedString> {
        match &self.source {
            Source::File(path) => files::copy_file(folder, path, &self.name),
            Source::Image(image) => files::write_file(folder, &self.name, &image.bytes),
        }
    }
}

fn has_extension(path: &Path, extensions: &[&str]) -> bool {
    let extension = path.extension().map(|text| text.to_ascii_lowercase());
    extension.is_some_and(|text| extensions.iter().any(|known| text == *known))
}

fn is_picture(path: &Path) -> bool {
    has_extension(path, &["gif", "jpeg", "jpg", "png", "webp"])
}

fn picture_size(path: &Path) -> Option<(u32, u32)> {
    let reader = ImageReader::open(path).ok()?.with_guessed_format().ok()?;
    reader.into_dimensions().ok()
}

/// Saves the files. Pictures become an album, one video a player, and the others a list of files.
pub fn save(uploads: &[Upload], folder: &Path) -> io::Result<Content> {
    let mut content = Content::default();
    for upload in uploads {
        let src = upload.save(folder)?;
        let path = Path::new(src.as_ref());
        match picture_size(path).filter(|_| is_picture(path)) {
            Some((width, height)) => content.photos.push(Photo {
                src,
                width,
                height,
                alt: upload.name.clone(),
            }),
            None => content.files.push(FileItem {
                id: upload.id.clone(),
                name: upload.name.clone(),
                size: upload.size,
                src: Some(src),
            }),
        }
    }
    if let [file] = content.files.as_slice()
        && has_extension(
            Path::new(file.name.as_ref()),
            &["m4v", "mkv", "mov", "mp4", "webm"],
        )
        && let Some(src) = &file.src
    {
        content.video = Some(Video {
            src: src.clone(),
            label: file.name.clone(),
            duration: 0.,
        });
        content.files.clear();
    }
    Ok(content)
}
