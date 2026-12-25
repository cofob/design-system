//! The pictures and the video of the first data. They are in the program.

use std::{
    path::Path,
    sync::{Arc, LazyLock},
};

use gpui::{Image, ImageFormat, ImageSource};

macro_rules! media {
    ($($name:literal),*) => {
        &[$((
            concat!("media/", $name),
            include_bytes!(concat!("../../assets/media/", $name)),
        )),*]
    };
}

const FILES: &[(&str, &[u8])] = media![
    "autumn.webp",
    "boat.webm",
    "boat.webp",
    "coast.webp",
    "dunes.webp",
    "forest.webp",
    "lake.webp",
    "night.webp",
    "ridge.webp",
    "snow.webp"
];

static IMAGES: LazyLock<Vec<(&str, Arc<Image>)>> = LazyLock::new(|| {
    let pictures = FILES.iter().filter(|(name, _)| name.ends_with(".webp"));
    pictures
        .map(|(name, bytes)| {
            let image = Image::from_bytes(ImageFormat::Webp, bytes.to_vec());
            (*name, Arc::new(image))
        })
        .collect()
});

pub fn media(name: &str) -> Option<&'static [u8]> {
    let (_, bytes) = FILES.iter().find(|(file, _)| *file == name)?;
    Some(bytes)
}

/// A picture of the program, or a file on the disk.
pub fn picture(src: &str) -> ImageSource {
    match IMAGES.iter().find(|(name, _)| *name == src) {
        Some((_, image)) => image.clone().into(),
        None => Path::new(src).into(),
    }
}
