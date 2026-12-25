//! A messenger with the cofob design system. The other people are simulated, and there is no server.

mod app;
mod chats;
mod conversation;
mod data;
mod dialogs;
mod format;
mod icons;
mod info;
mod links;
mod media;
mod store;
mod types;

use gpui::App;

pub use app::{Main, NewChat, NewGroup, NextChat, OpenSettings, PreviousChat, Search};
pub use links::{SCHEME, open_link};
pub use store::{Messenger, Options};

/// Reads the state and binds the keys. Call it before you open the window with [`Main`].
pub fn init(options: Options, cx: &mut App) {
    media::player::Player::start(options.devices, cx);
    let folder = options.folder.clone().filter(|_| options.devices);
    media::stickers::Stickers::start(folder, cx);
    Messenger::start(options, cx);
    app::bind_keys(cx);
}
