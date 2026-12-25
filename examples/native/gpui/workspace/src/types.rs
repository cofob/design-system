use std::path::PathBuf;

use cofob_design_system::{ColorMode, Density};
use gpui::SharedString;
use jiff::Timestamp;
use serde::{Deserialize, Serialize};

pub type Id = SharedString;

/// The person who uses the app.
pub const YOU: &str = "you";

/// A fixed set of values with their labels, for a field and for the file on the disk.
macro_rules! choices {
    ($name:ident { $($variant:ident: $id:literal, $label:literal;)* }) => {
        #[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
        pub enum $name { $(#[serde(rename = $id)] $variant),* }

        impl $name {
            pub const ALL: &[Self] = &[$(Self::$variant),*];

            pub const fn id(self) -> &'static str {
                match self { $(Self::$variant => $id),* }
            }

            pub const fn label(self) -> &'static str {
                match self { $(Self::$variant => $label),* }
            }

            pub fn find(id: &str) -> Option<Self> {
                Self::ALL.iter().copied().find(|value| value.id() == id)
            }

            /// The values and labels for a field.
            pub fn options() -> impl Iterator<Item = (&'static str, &'static str)> {
                Self::ALL.iter().map(|value| (value.id(), value.label()))
            }
        }
    };
}

choices!(Presence {
    Online: "online", "Online";
    Away: "away", "Away";
    Offline: "offline", "Offline";
});

choices!(Area {
    Hardware: "hardware", "Hardware";
    Firmware: "firmware", "Firmware";
    Website: "website", "Website";
    Field: "field", "Field tests";
});

choices!(Status {
    Todo: "todo", "To do";
    Doing: "doing", "In progress";
    Done: "done", "Done";
});

choices!(FileKind {
    Image: "image", "Images";
    Video: "video", "Videos";
    Audio: "audio", "Sounds";
    Recording: "recording", "Terminal recordings";
    Text: "text", "Text";
});

choices!(Mode {
    Light: "light", "Light";
    Dark: "dark", "Dark";
    System: "system", "System";
});

choices!(Space {
    Comfortable: "comfortable", "Comfortable";
    Compact: "compact", "Compact";
    Dense: "dense", "Dense";
});

impl From<Mode> for ColorMode {
    fn from(mode: Mode) -> Self {
        match mode {
            Mode::Light => Self::Light,
            Mode::Dark => Self::Dark,
            Mode::System => Self::System,
        }
    }
}

impl From<ColorMode> for Mode {
    fn from(mode: ColorMode) -> Self {
        match mode {
            ColorMode::Light => Self::Light,
            ColorMode::Dark => Self::Dark,
            ColorMode::System => Self::System,
        }
    }
}

impl From<Space> for Density {
    fn from(space: Space) -> Self {
        match space {
            Space::Comfortable => Self::Comfortable,
            Space::Compact => Self::Compact,
            Space::Dense => Self::Dense,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub color_mode: Mode,
    pub density: Space,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            color_mode: Mode::System,
            density: Space::Compact,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Person {
    pub id: Id,
    pub name: SharedString,
    pub role: SharedString,
    pub presence: Presence,
}

impl Person {
    pub fn first_name(&self) -> &str {
        self.name.split(' ').next().unwrap_or_default()
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct NoteVersion {
    pub id: Id,
    pub at: Timestamp,
    pub author: Id,
    pub title: SharedString,
    pub body: SharedString,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: Id,
    pub title: SharedString,
    /// Markdown.
    pub body: SharedString,
    pub tags: Vec<SharedString>,
    pub author: Id,
    pub updated_at: Timestamp,
    /// Older versions, the newest first.
    pub versions: Vec<NoteVersion>,
}

impl Note {
    pub fn name(&self) -> SharedString {
        name(&self.title, "Note without a title")
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct StoredFile {
    pub id: Id,
    pub name: SharedString,
    pub kind: FileKind,
    /// In bytes.
    pub size: u64,
    pub author: Id,
    pub at: Timestamp,
    /// The content of a text file.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub text: Option<SharedString>,
    /// The copy of a file of the user. The media of the first data are in the program.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub path: Option<PathBuf>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Step {
    pub id: Id,
    pub text: SharedString,
    pub done: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Task {
    pub id: Id,
    pub title: SharedString,
    pub description: SharedString,
    pub status: Status,
    pub area: Area,
    pub people: Vec<Id>,
    /// An ISO date, or an empty text.
    pub due: SharedString,
    pub steps: Vec<Step>,
}

impl Task {
    pub fn name(&self) -> SharedString {
        name(&self.title, "Task without a title")
    }

    pub fn has(&self, person: &str) -> bool {
        self.people.iter().any(|id| id == person)
    }

    /// The number of complete steps and of all steps.
    pub fn progress(&self) -> (usize, usize) {
        let done = self.steps.iter().filter(|step| step.done).count();
        (done, self.steps.len())
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Notification {
    pub id: Id,
    pub at: Timestamp,
    pub text: SharedString,
    /// The address of the page.
    pub path: SharedString,
    pub read: bool,
}

fn name(title: &SharedString, empty: &'static str) -> SharedString {
    if title.trim().is_empty() {
        empty.into()
    } else {
        title.clone()
    }
}
