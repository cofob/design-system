//! The list of chats and the search.

mod avatar;
mod list;
mod menu;
mod search;

pub use avatar::{chat_avatar, person_avatar};
pub use list::ChatList;
pub use menu::{chat_menu, run_chat_action};
