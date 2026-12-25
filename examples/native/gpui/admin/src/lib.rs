//! The administration of a hosting platform with the cofob design system. The server is simulated on the device.

mod components;
mod format;
mod icons;
mod pages;
mod router;
mod server;
mod shell;
mod store;
mod types;

use gpui::App;

pub use router::{Route, current, open};
pub use server::Clock;
pub use shell::{
    AddService, Back, Forward, ImportBackup, InviteMembers, Main, OpenAccount, OpenBackups,
    OpenCommands, OpenMembers, OpenOverview, OpenServices, SearchPage, ShowShortcuts,
};
pub use store::{Options, Store, settings::Settings};

/// Loads the data and binds the keys. Call it before you open the window with [`Main`].
pub fn init(options: Options, cx: &mut App) {
    router::Router::start(cx);
    Store::start(options, cx);
    shell::bind_keys(cx);
}
