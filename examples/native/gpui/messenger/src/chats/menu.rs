use cofob_design_system::{MenuEntry, MenuGroup, MenuItem, Toast};
use gpui::App;

use crate::{
    icons,
    store::Messenger,
    types::{Chat, ChatKind, Id},
};

/// The menu of a chat in the list and in the bar of the conversation.
pub fn chat_menu(messenger: &Messenger, chat: &Chat) -> Vec<MenuEntry> {
    let (pin, pin_icon) = if chat.pinned {
        ("Unpin", icons::PIN_OFF)
    } else {
        ("Pin", icons::PIN)
    };
    let (mute, mute_icon) = if chat.muted {
        ("Unmute", icons::BELL)
    } else {
        ("Mute", icons::BELL_OFF)
    };
    let archive = if chat.archived {
        "Move out of archive"
    } else {
        "Archive"
    };
    let read = if messenger.is_unread(chat) {
        MenuItem::new("read", "Mark as read").icon(icons::MAIL_OPEN)
    } else {
        MenuItem::new("unread", "Mark as unread").icon(icons::MAIL)
    };
    let folders = messenger.folders.iter().map(|folder| {
        MenuItem::new(format!("folder:{}", folder.id), folder.name.clone())
            .checkbox(folder.chats.contains(&chat.id))
            .keep_open(true)
    });
    let mut entries: Vec<MenuEntry> = vec![
        MenuItem::new("pin", pin).icon(pin_icon).into(),
        read.into(),
        MenuItem::new("mute", mute).icon(mute_icon).into(),
        MenuItem::new("archive", archive)
            .icon(icons::ARCHIVE)
            .into(),
        MenuItem::new("folders", "Folders")
            .icon(icons::FOLDER_CLOSED)
            .disabled(messenger.folders.is_empty())
            .submenu(folders)
            .into(),
    ];
    if chat.kind != ChatKind::Saved {
        let delete = MenuItem::new("delete", "Delete")
            .icon(icons::TRASH_2)
            .destructive(true);
        entries.push(MenuGroup::new([delete]).into());
    }
    entries
}

pub fn run_chat_action(id: &Id, action: &str, cx: &mut App) {
    Messenger::change(cx, |messenger, cx| {
        let Some(chat) = messenger.chat(id).cloned() else {
            return;
        };
        let toast = match action {
            "pin" => {
                messenger.update_chat(id, cx, |chat| chat.pinned = !chat.pinned);
                None
            }
            "read" => {
                messenger.mark_read(id, cx);
                None
            }
            "unread" => {
                messenger.update_chat(id, cx, |chat| chat.marked_unread = true);
                None
            }
            "mute" => {
                messenger.update_chat(id, cx, |chat| chat.muted = !chat.muted);
                None
            }
            "archive" => {
                messenger.update_chat(id, cx, |chat| {
                    chat.archived = !chat.archived;
                    chat.pinned = false;
                });
                let title = if chat.archived {
                    "Moved out of archive"
                } else {
                    "Archived"
                };
                let id = id.clone();
                Some(Toast::new(title).action("Undo", move |_, cx| {
                    Messenger::change(cx, |messenger, cx| {
                        messenger.update_chat(&id, cx, |now| {
                            now.archived = chat.archived;
                            now.pinned = chat.pinned;
                        });
                    });
                }))
            }
            "delete" => messenger.delete_chat(id, cx).map(|deleted| {
                let title = format!("{} deleted", chat.title);
                Toast::new(title).action("Undo", move |_, cx| {
                    let deleted = deleted.clone();
                    Messenger::change(cx, |messenger, cx| messenger.restore_chat(deleted, cx));
                })
            }),
            _ => {
                if let Some(folder) = action.strip_prefix("folder:") {
                    messenger.toggle_folder(folder, id, cx);
                }
                None
            }
        };
        if let Some(toast) = toast {
            messenger.show_toast(toast, cx);
        }
    });
}
