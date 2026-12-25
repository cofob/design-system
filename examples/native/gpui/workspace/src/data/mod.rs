//! The first data: a team of six that builds a weather station.

mod files;
pub mod media;
mod notes;
mod tasks;

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::{
    format::Format,
    types::{Note, Notification, Person, Presence, StoredFile, Task, YOU},
};

/// Everything that the app shows and that the device keeps, without the settings.
#[derive(Clone, Serialize, Deserialize)]
pub struct Data {
    pub people: Vec<Person>,
    pub notes: Vec<Note>,
    pub files: Vec<StoredFile>,
    pub tasks: Vec<Task>,
    pub notifications: Vec<Notification>,
    /// The copies of deleted files. The next start removes them, so the files can come back until then.
    #[serde(default)]
    pub deleted: Vec<PathBuf>,
    /// False until the first dialog closes.
    pub welcomed: bool,
}

impl Data {
    pub fn sample(format: &Format) -> Self {
        Self {
            people: people(),
            notes: notes::notes(format),
            files: files::files(format),
            tasks: tasks::tasks(format),
            notifications: notifications(format),
            deleted: Vec::new(),
            welcomed: false,
        }
    }
}

fn people() -> Vec<Person> {
    let person = |id: &'static str, name: &'static str, role: &'static str, presence| Person {
        id: id.into(),
        name: name.into(),
        role: role.into(),
        presence,
    };
    vec![
        person(YOU, "Alex Morgan", "Coordination", Presence::Online),
        person("mira", "Mira Holt", "Electronics", Presence::Online),
        person("jonas", "Jonas Adler", "Firmware", Presence::Online),
        person("priya", "Priya Nair", "Website", Presence::Away),
        person("tomas", "Tomas Rey", "Field tests", Presence::Offline),
        person("lena", "Lena Brandt", "Case", Presence::Online),
    ]
}

fn notifications(format: &Format) -> Vec<Notification> {
    let notification = |at, text: &'static str, path: &'static str, read| Notification {
        id: path.into(),
        at,
        text: text.into(),
        path: path.into(),
        read,
    };
    vec![
        notification(
            format.minutes_ago(48),
            "Mira added you to the task Order bearings",
            "/tasks?task=bearings",
            false,
        ),
        notification(
            format.minutes_ago(95),
            "Jonas added the file wind-tests.cast",
            "/files?file=wind-tests",
            false,
        ),
        notification(
            format.days_ago(1, (16, 12)),
            "Lena added you to the task Choose the final case",
            "/tasks?task=final-case",
            true,
        ),
    ]
}
