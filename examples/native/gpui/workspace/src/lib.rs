//! Notes, files, and tasks of a team with the cofob design system. The data stay on the device.

mod components;
mod data;
mod format;
mod icons;
mod media;
mod pages;
mod references;
mod router;
mod shell;
mod store;
mod types;

use gpui::App;

pub use router::{Route, current, open};
pub use shell::{
    Back, Forward, Main, NewNote, NewTask, OpenFiles, OpenNotes, OpenSettings, OpenTasks,
    OpenToday, Search, SearchPage, UploadFiles,
};
pub use store::{Options, Workspace};
pub use types::{Mode, Settings, Status};

/// Reads the data and binds the keys. Call it before you open the window with [`Main`].
pub fn init(options: Options, cx: &mut App) {
    router::Router::start(cx);
    Workspace::start(options, cx);
    shell::bind_keys(cx);
}
