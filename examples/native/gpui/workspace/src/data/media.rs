//! The media of the first data. They are in the program.

use std::sync::{Arc, LazyLock};

use gpui::{Image, ImageFormat};

macro_rules! media {
    ($($id:literal: $name:literal),* $(,)?) => {
        &[$((
            $id,
            include_bytes!(concat!("../../assets/files/", $name)),
        )),*]
    };
}

const FILES: &[(&str, &[u8])] = media![
    "anemometer": "anemometer.webm",
    "buzzer-battery": "buzzer-battery.wav",
    "buzzer-storm": "buzzer-storm.wav",
    "case-front": "case-front.webp",
    "flash-station": "flash-station.cast",
    "temperature-week": "temperature-week.webp",
    "test-site": "test-site.webp",
    "website-station": "website-station.webp",
    "wind-tests": "wind-tests.cast",
    "wind-vane": "wind-vane.webp",
    "wiring": "wiring.webp",
];

static PICTURES: LazyLock<Vec<(&str, Arc<Image>)>> = LazyLock::new(|| {
    let pictures = FILES
        .iter()
        .filter(|(_, bytes)| bytes.starts_with(b"RIFF") && bytes[8..].starts_with(b"WEBP"));
    pictures
        .map(|(id, bytes)| {
            let image = Image::from_bytes(ImageFormat::Webp, bytes.to_vec());
            (*id, Arc::new(image))
        })
        .collect()
});

/// The content of a file.
pub fn content(id: &str) -> Option<&'static [u8]> {
    let (_, bytes) = FILES.iter().find(|(known, _)| *known == id)?;
    Some(bytes)
}

pub fn picture(id: &str) -> Option<Arc<Image>> {
    let (_, image) = PICTURES.iter().find(|(known, _)| *known == id)?;
    Some(image.clone())
}
