use cofob_design_system::{
    Button, ButtonVariant, ContextMenu, Gap, Inline, Link, MenuGroup, MenuItem, Size, Stack, Table,
    TableCell, TableColumn, TableRow, Text, Theme, color, length,
};
use gpui::{
    App, Div, InteractiveElement as _, MouseButton, ParentElement as _, Pixels, Point, Role,
    StatefulInteractiveElement as _, Styled as _, Window, div, rems,
};

use crate::example::{example, page, wide_example};

fn button(label: &'static str) -> Button {
    Button::new(label, label).variant(ButtonVariant::Secondary)
}

const FILES: [(&str, bool); 2] = [("report.pdf", false), ("budget.csv", true)];

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let pinned = window.use_keyed_state("pinned", cx, |_, _| true);

    page(window, cx)
        .child(example(
            "Basic",
            ContextMenu::new("file", "File actions")
                .item(MenuItem::new("rename", "Rename"))
                .item(MenuItem::new("delete", "Delete").destructive(true))
                .child(button("report.pdf")),
        ))
        .child(wide_example("Items for the clicked row", rows(window, cx)))
        .child(example(
            "Groups, shortcuts, and a submenu",
            ContextMenu::new("note", "Note actions")
                .item(MenuGroup::new([
                    MenuItem::new("copy", "Copy").shortcut("mod+c"),
                    MenuItem::new("pinned", "Pinned").checkbox(*pinned.read(cx)),
                    MenuItem::new("move", "Move to").submenu([
                        MenuItem::new("work", "Work"),
                        MenuItem::new("home", "Home"),
                    ]),
                ]))
                .item(MenuGroup::new([MenuItem::new("delete", "Delete")
                    .destructive(true)
                    .shortcut("Delete")]))
                .on_select(move |id, _, cx| {
                    if id == "pinned" {
                        let value = *pinned.read(cx);
                        pinned.write(cx, !value);
                    }
                })
                .child(button("Shopping list")),
        ))
        .child(wide_example("Open from code", map(window, cx)))
        .child(example(
            "Sizes",
            Inline::new().gap(Gap::Sm).children(
                [
                    ("Small", Size::Sm),
                    ("Medium", Size::Md),
                    ("Large", Size::Lg),
                ]
                .map(|(label, size)| {
                    ContextMenu::new(label, label)
                        .item(MenuItem::new("list", "List"))
                        .item(MenuItem::new("board", "Board"))
                        .size(size)
                        .child(button(label))
                }),
            ),
        ))
}

fn rows(window: &mut Window, cx: &mut App) -> Stack {
    let file = window.use_keyed_state("file", cx, |_, _| 0);
    let status = window.use_keyed_state("status", cx, |_, _| "Nothing selected".to_string());
    let (name, locked) = FILES[*file.read(cx)];
    Stack::new()
        .gap(Gap::Sm)
        .child(Text::new(status.read(cx).clone()))
        .child(
            ContextMenu::new("row", format!("Actions for {name}"))
                .item(MenuItem::new("download", format!("Download {name}")))
                .item(
                    MenuItem::new("delete", "Delete")
                        .destructive(true)
                        .disabled(locked),
                )
                .on_select(move |id, _, cx| status.write(cx, format!("{id}: {name}")))
                .child(
                    Table::new("files", "Files")
                        .column(TableColumn::new("File"))
                        .column(TableColumn::new("State"))
                        .rows(FILES.len(), move |index, _, _| {
                            let (name, locked) = FILES[index];
                            let file = file.clone();
                            TableRow::new()
                                .cell(TableCell::element(Link::new(name, name)))
                                .cell(if locked { "Locked" } else { "" })
                                .on_context_menu(move |_, cx| file.write(cx, index))
                        }),
                ),
        )
}

fn map(window: &mut Window, cx: &mut App) -> Stack {
    let position = window.use_keyed_state("position", cx, |_, _| None::<Point<Pixels>>);
    let theme = Theme::current(window, cx);
    let open = position.clone();
    Stack::new()
        .gap(Gap::Sm)
        .child(Text::new(if position.read(cx).is_some() {
            "Open"
        } else {
            "Closed"
        }))
        .child(
            div()
                .id("map")
                .role(Role::Group)
                .aria_label("Map")
                .h(rems(12.))
                .rounded(length(theme.metrics.radius_xl))
                .border_1()
                .border_color(color(theme.palette.border))
                .on_mouse_down(MouseButton::Right, move |event, _, cx| {
                    open.write(cx, Some(event.position));
                }),
        )
        .child(
            ContextMenu::new("map-menu", "Map actions")
                .item(MenuItem::new("add", "Add a pin"))
                .item(MenuItem::new("center", "Center the map"))
                .position(*position.read(cx))
                .on_position_change(move |value, _, cx| position.write(cx, value)),
        )
}
