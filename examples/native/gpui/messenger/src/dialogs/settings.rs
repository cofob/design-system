use cofob_design_system::{
    AnimatedStickerToggle, Button, ButtonVariant, ByteUnits, ConfirmOptions, DescriptionItem,
    DescriptionList, DescriptionListLayout, Fieldset, Form, Gap, Icon, IconButton, IconButtonSize,
    Kbd, SegmentedControl, Size, Stack, Switch, TextField, TextFieldState, TextPart,
    confirm_dialog, format_bytes,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString, Task,
    Window, div, prelude::FluentBuilder as _,
};

use super::frame;
use crate::{
    format, icons,
    media::player::Player,
    store::{Messenger, files},
    types::{Mode, Space},
};

const SHORTCUTS: [(&str, &str); 7] = [
    ("mod+k", "Search"),
    ("mod+n", "New chat"),
    ("mod+,", "Settings"),
    ("alt+arrowdown", "Next chat"),
    ("alt+arrowup", "Previous chat"),
    ("arrowup", "Edit your last message, if the field is empty"),
    ("escape", "Cancel a reply, a change, or a selection"),
];

pub struct SettingsDialog {
    folder: Entity<TextFieldState>,
    /// The size of the files, when it is known.
    files: Option<u64>,
    _measure: Task<()>,
}

impl SettingsDialog {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let messenger = Messenger::global(cx);
        cx.observe(&messenger, |_, _, cx| cx.notify()).detach();
        let folder = messenger.read(cx).files_folder();
        let size = cx.background_spawn(async move { files::files_size(&folder) });
        Self {
            folder: cx.new(|cx| TextFieldState::new(window, cx).max_length(24, cx)),
            files: None,
            _measure: cx.spawn(async move |this, cx| {
                let size = size.await;
                this.update(cx, |this, cx| {
                    this.files = Some(size);
                    cx.notify();
                })
                .ok();
            }),
        }
    }

    fn add_folder(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let name: SharedString = self.folder.read(cx).value(cx).trim().to_string().into();
        if !name.is_empty() {
            Messenger::change(cx, |messenger, cx| messenger.add_folder(name, cx));
            self.folder
                .update(cx, |field, cx| field.set_value("", window, cx));
        }
    }

    fn folders(&self, cx: &mut Context<Self>) -> Fieldset {
        let folders = Messenger::get(cx).folders.iter();
        let folders: Vec<_> = folders
            .map(|folder| {
                let label = SharedString::from(format!("Delete the folder {}", folder.name));
                let id = folder.id.clone();
                let delete = IconButton::new(format!("delete {}", folder.id), label.clone())
                    .icon(Icon::new(icons::TRASH_2))
                    .size(IconButtonSize::Sm)
                    .variant(ButtonVariant::Ghost)
                    .on_click(move |_, _, cx| {
                        Messenger::change(cx, |messenger, cx| messenger.remove_folder(&id, cx));
                    });
                DescriptionItem::new(folder.name.clone(), TextPart::element(label, delete))
                    .detail(format::count(folder.chats.len(), "chat"))
            })
            .collect();
        let this = cx.entity();
        let field = TextField::new(&self.folder).label("New folder").trailing(
            IconButton::new("add-folder", "Add folder")
                .icon(Icon::new(icons::PLUS))
                .size(IconButtonSize::Sm)
                .variant(ButtonVariant::Ghost)
                .on_click(cx.listener(|this, _, window, cx| this.add_folder(window, cx))),
        );
        let form = Form::new("new-folder")
            .on_submit(move |window, cx| this.update(cx, |this, cx| this.add_folder(window, cx)))
            .child(field);
        Fieldset::new("folders", "Folders")
            .when(!folders.is_empty(), |this| {
                this.child(rows("folder-list", folders))
            })
            .child(form)
    }

    fn storage(&self, cx: &mut Context<Self>) -> Fieldset {
        let messenger = Messenger::get(cx);
        let bytes = |size: u64| format_bytes(size as f64, ByteUnits::Decimal);
        let messages = if messenger.saved {
            bytes(messenger.saved_size())
        } else {
            "The device does not save".into()
        };
        let sizes = [
            DescriptionItem::new("Messages", messages),
            DescriptionItem::new("Files", self.files.map(bytes).unwrap_or_default()),
        ];
        let delete = Button::new("reset", "Delete all changes")
            .variant(ButtonVariant::Danger)
            .size(Size::Sm)
            .on_click(|_, window, cx| {
                let question = ConfirmOptions::new("Delete all changes?")
                    .description("The chats start again with the first data.")
                    .confirm_label("Delete")
                    .danger(true);
                confirm_dialog(question, window, cx, |confirmed, _, cx| {
                    if confirmed {
                        // A file cannot be removed while it plays.
                        Player::global(cx).update(cx, Player::stop);
                        Messenger::change(cx, |messenger, cx| {
                            files::remove_files(&messenger.files_folder());
                            messenger.reset(cx);
                        });
                    }
                });
            });
        Fieldset::new("storage", "Storage")
            .child(rows("sizes", sizes))
            .child(div().child(delete))
    }
}

fn rows(id: &'static str, items: impl IntoIterator<Item = DescriptionItem>) -> DescriptionList {
    let list = DescriptionList::new(id)
        .layout(DescriptionListLayout::SideBySide)
        .align_end(true);
    items.into_iter().fold(list, DescriptionList::item)
}

impl Render for SettingsDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let settings = Messenger::get(cx).settings;
        let color_mode = match settings.color_mode {
            Mode::Light => "light",
            Mode::Dark => "dark",
            Mode::System => "system",
        };
        let density = match settings.density {
            Space::Comfortable => "comfortable",
            Space::Compact => "compact",
            Space::Dense => "dense",
        };
        let theme = SegmentedControl::new("theme", "Theme")
            .options([("light", "Light"), ("dark", "Dark"), ("system", "System")])
            .value(color_mode)
            .size(Size::Sm)
            .full_width(true)
            .on_value_change(|value, _, cx| {
                let mode = match value.as_ref() {
                    "light" => Mode::Light,
                    "dark" => Mode::Dark,
                    _ => Mode::System,
                };
                Messenger::change(cx, |messenger, cx| {
                    messenger.change_settings(cx, |settings| settings.color_mode = mode);
                });
            });
        let density = SegmentedControl::new("density", "Density")
            .options([
                ("comfortable", "Comfortable"),
                ("compact", "Compact"),
                ("dense", "Dense"),
            ])
            .value(density)
            .size(Size::Sm)
            .full_width(true)
            .on_value_change(|value, _, cx| {
                let density = match value.as_ref() {
                    "comfortable" => Space::Comfortable,
                    "compact" => Space::Compact,
                    _ => Space::Dense,
                };
                Messenger::change(cx, |messenger, cx| {
                    messenger.change_settings(cx, |settings| settings.density = density);
                });
            });
        let switches = Stack::new()
            .gap(Gap::Sm)
            .child(
                Switch::new("notify", "Notifications")
                    .checked(settings.notify)
                    .on_checked_change(|checked, _, cx| {
                        Messenger::change(cx, |messenger, cx| {
                            messenger.change_settings(cx, |settings| settings.notify = checked);
                        });
                    }),
            )
            .child(
                AnimatedStickerToggle::new("stickers")
                    .enabled(settings.stickers)
                    .on_enabled_change(|enabled, _, cx| {
                        Messenger::change(cx, |messenger, cx| {
                            messenger.change_settings(cx, |settings| settings.stickers = enabled);
                        });
                    }),
            )
            .child(
                Switch::new("activity", "Answers of the other people")
                    .checked(settings.activity)
                    .on_checked_change(|checked, _, cx| {
                        Messenger::change(cx, |messenger, cx| {
                            messenger.change_settings(cx, |settings| settings.activity = checked);
                        });
                    }),
            );
        let shortcuts = SHORTCUTS
            .map(|(keys, label)| DescriptionItem::new(label, Kbd::shortcut(keys).id(keys)));
        frame("Settings", cx).size(Size::Md).child(
            Stack::new()
                .gap(Gap::Lg)
                .child(theme)
                .child(density)
                .child(switches)
                .child(self.folders(cx))
                .child(Fieldset::new("shortcuts", "Shortcuts").child(rows("keys", shortcuts)))
                .child(self.storage(cx)),
        )
    }
}
