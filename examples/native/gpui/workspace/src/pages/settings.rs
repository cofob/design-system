use cofob_design_system::{
    Button, ButtonVariant, ByteUnits, ConfirmOptions, ContainerSize, DescriptionItem,
    DescriptionList, DescriptionListLayout, Fieldset, Gap, Kbd, SegmentedControl, Stack, Switch,
    TextEvent, TextField, TextFieldState, confirm_dialog, format_bytes,
};
use gpui::{
    App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Styled as _,
    Task, Window, div,
};

use super::text_field;
use crate::{
    components::Page,
    router,
    shell::SHORTCUTS,
    store::{Workspace, files},
    types::{Mode, Presence, Space},
};

pub struct SettingsPage {
    name: Entity<TextFieldState>,
    role: Entity<TextFieldState>,
    /// The size of the files, when it is known.
    files: Option<u64>,
    _measure: Task<()>,
}

impl SettingsPage {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let workspace = Workspace::global(cx);
        cx.observe(&workspace, |_, _, cx| cx.notify()).detach();
        let you = Workspace::get(cx).you().clone();
        let name = text_field(you.name, window, cx);
        cx.subscribe(&name, |_, name, event, cx| {
            let text = name.read(cx).value(cx).trim().to_string();
            if matches!(event, TextEvent::Change) && !text.is_empty() {
                Workspace::change(cx, |workspace, _| workspace.rename(text.into()));
            }
        })
        .detach();
        let role = text_field(you.role, window, cx);
        cx.subscribe(&role, |_, role, event, cx| {
            if matches!(event, TextEvent::Change) {
                let text = role.read(cx).value(cx).trim().to_string();
                Workspace::change(cx, |workspace, _| workspace.set_role(text.into()));
            }
        })
        .detach();
        let folder = workspace.read(cx).files_folder();
        let size = cx.background_spawn(async move { files::size(&folder) });
        Self {
            name,
            role,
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

    fn profile(&self, cx: &App) -> Fieldset {
        let empty = self.name.read(cx).value(cx).trim().is_empty();
        let status = SegmentedControl::new("status", "Status")
            .options(Presence::options())
            .value(Workspace::get(cx).you().presence.id())
            .on_value_change(|id, _, cx| {
                if let Some(presence) = Presence::find(id) {
                    Workspace::change(cx, |workspace, _| workspace.set_presence(presence));
                }
            });
        Fieldset::new("profile", "Profile")
            .child(
                TextField::new(&self.name)
                    .label("Name")
                    .error(empty.then_some("Write your name.")),
            )
            .child(TextField::new(&self.role).label("Role"))
            .child(status)
    }

    fn storage(&self, cx: &App) -> Fieldset {
        let workspace = Workspace::get(cx);
        let bytes = |size: u64| format_bytes(size as f64, ByteUnits::Decimal);
        let sizes = [
            DescriptionItem::new("Notes and tasks", bytes(workspace.saved_size())),
            DescriptionItem::new("Your files", self.files.map(bytes).unwrap_or_default()),
        ];
        let reset = Button::new("reset", "Reset all data")
            .variant(ButtonVariant::Danger)
            .on_click(|_, window, cx| reset(window, cx));
        Fieldset::new("storage", "Storage")
            .child(rows("sizes", sizes))
            .child(div().flex().child(reset))
    }
}

/// Asks, and then starts again with the first data.
fn reset(window: &mut Window, cx: &mut App) {
    let question = ConfirmOptions::new("Reset all data?")
        .description("Your notes, files, and tasks are deleted from this device.")
        .confirm_label("Reset")
        .danger(true);
    confirm_dialog(question, window, cx, |confirmed, _, cx| {
        if confirmed {
            Workspace::change(cx, |workspace, _| workspace.reset());
            router::open("/", cx);
            Workspace::toast("The sample data is back.", cx);
        }
    });
}

fn rows(id: &'static str, items: impl IntoIterator<Item = DescriptionItem>) -> DescriptionList {
    let list = DescriptionList::new(id)
        .layout(DescriptionListLayout::SideBySide)
        .align_end(true);
    items.into_iter().fold(list, DescriptionList::item)
}

fn appearance(cx: &App) -> Fieldset {
    let settings = Workspace::get(cx).settings;
    let theme = SegmentedControl::new("theme", "Theme")
        .options(Mode::options())
        .value(settings.color_mode.id())
        .on_value_change(|id, _, cx| {
            if let Some(mode) = Mode::find(id) {
                Workspace::change_settings(cx, |settings| settings.color_mode = mode);
            }
        });
    let density = SegmentedControl::new("density", "Density")
        .options(Space::options())
        .value(settings.density.id())
        .on_value_change(|id, _, cx| {
            if let Some(density) = Space::find(id) {
                Workspace::change_settings(cx, |settings| settings.density = density);
            }
        });
    Fieldset::new("appearance", "Appearance")
        .child(theme)
        .child(density)
}

fn test(cx: &App) -> Fieldset {
    let connection = Switch::new("connection", "No connection")
        .description("Uploads fail.")
        .checked(!Workspace::get(cx).connected)
        .on_checked_change(|checked, _, cx| {
            Workspace::change(cx, |workspace, _| workspace.connected = !checked);
        });
    Fieldset::new("test", "Test").child(connection)
}

impl Render for SettingsPage {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let shortcuts = SHORTCUTS
            .map(|(keys, _, label)| DescriptionItem::new(label, Kbd::shortcut(keys).id(keys)));
        Page::new("Settings").size(ContainerSize::Narrow).child(
            Stack::new()
                .gap(Gap::Xl)
                .child(self.profile(cx))
                .child(appearance(cx))
                .child(Fieldset::new("shortcuts", "Shortcuts").child(rows("keys", shortcuts)))
                .child(self.storage(cx))
                .child(test(cx)),
        )
    }
}
