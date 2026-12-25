//! The settings on the device: one JSON file.

use std::{
    env, fs, io,
    path::{Path, PathBuf},
};

use cofob_design_system::{ColorMode, Density};
use serde::{Deserialize, Serialize};

use crate::types::NotificationKind;

const FILE: &str = "settings.json";

/// A column of the services that a person can hide.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ServiceColumn {
    Type,
    Region,
    Requests,
    Traffic,
    Latency,
    Deployed,
}

impl ServiceColumn {
    pub const ALL: [Self; 6] = [
        Self::Type,
        Self::Region,
        Self::Requests,
        Self::Traffic,
        Self::Latency,
        Self::Deployed,
    ];

    pub const fn label(self) -> &'static str {
        match self {
            Self::Type => "Type",
            Self::Region => "Region",
            Self::Requests => "Requests",
            Self::Traffic => "Traffic",
            Self::Latency => "Latency",
            Self::Deployed => "Deployed",
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    #[serde(with = "ColorModeName")]
    pub color_mode: ColorMode,
    #[serde(with = "DensityName")]
    pub density: Density,
    /// The name of the time zone. Without one, it is the time zone of the system.
    pub time_zone: Option<String>,
    pub single_key_shortcuts: bool,
    pub service_columns: Vec<ServiceColumn>,
    pub notifications: Vec<NotificationKind>,
    /// Milliseconds that each request takes.
    pub delay: u64,
    /// All requests fail.
    pub failing: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            color_mode: ColorMode::System,
            density: Density::Compact,
            time_zone: None,
            single_key_shortcuts: true,
            service_columns: ServiceColumn::ALL
                .into_iter()
                .filter(|column| *column != ServiceColumn::Latency)
                .collect(),
            notifications: NotificationKind::ALL.into(),
            delay: 400,
            failing: false,
        }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(remote = "ColorMode", rename_all = "camelCase")]
enum ColorModeName {
    Light,
    Dark,
    System,
}

#[derive(Serialize, Deserialize)]
#[serde(remote = "Density", rename_all = "camelCase")]
enum DensityName {
    Comfortable,
    Compact,
    Dense,
}

/// The folder for the settings of this app.
pub fn config_folder() -> Option<PathBuf> {
    let home = env::home_dir()?;
    let folder = if cfg!(target_os = "macos") {
        home.join("Library/Application Support")
    } else if cfg!(target_os = "windows") {
        env::var_os("APPDATA").map(PathBuf::from)?
    } else {
        let folder = env::var_os("XDG_CONFIG_HOME").map(PathBuf::from);
        folder.unwrap_or_else(|| home.join(".config"))
    };
    Some(folder.join("cofob-admin"))
}

/// What the device has at the start.
pub enum Found {
    Nothing,
    Saved(Box<Settings>),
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
    match text.and_then(|text| serde_json::from_slice(&text).ok()) {
        Some(saved) => Found::Saved(Box::new(saved)),
        None => keep(folder).map_or(Found::Blocked(path), Found::Kept),
    }
}

/// The name for a file that was not readable. The first one has no number.
fn old(folder: &Path, number: u32) -> PathBuf {
    folder.join(match number {
        1 => "settings.old.json".into(),
        _ => format!("settings.old-{number}.json"),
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
pub fn write(folder: &Path, settings: &Settings) -> io::Result<()> {
    fs::create_dir_all(folder)?;
    let new = folder.join("settings.new.json");
    fs::write(&new, serde_json::to_vec_pretty(settings)?)?;
    fs::rename(new, folder.join(FILE))
}
