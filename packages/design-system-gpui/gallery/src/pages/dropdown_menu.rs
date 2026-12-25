use cofob_design_system::{
    Align, Button, ButtonVariant, DropdownMenu, Gap, Icon, IconButton, Inline, MenuGroup, MenuItem, Side,
    Size, Stack, Table, TableCell, TableColumn, TableRow, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window, rems};

use crate::{
    example::{example, page, wide_example},
    icons::{COPY, DOWNLOAD, ELLIPSIS, PENCIL},
};

fn formats() -> [MenuItem; 2] {
    [MenuItem::new("pdf", "PDF"), MenuItem::new("csv", "CSV")]
}

fn views() -> [MenuItem; 2] {
    [
        MenuItem::new("list", "List"),
        MenuItem::new("board", "Board"),
    ]
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let order = window.use_keyed_state("order", cx, |_, _| SharedString::from("newest"));
    let is_open = *open.read(cx);

    page(window, cx)
        .child(example(
            "Basic",
            DropdownMenu::new("note", "Note actions")
                .item(MenuItem::new("edit", "Edit"))
                .item(MenuItem::new("duplicate", "Duplicate")),
        ))
        .child(example(
            "Links, disabled and destructive items",
            DropdownMenu::new("project", "Project actions")
                .item(MenuItem::new("history", "View history").href("https://design.cofob.dev"))
                .item(MenuItem::new("restore", "Restore").disabled(true))
                .item(MenuItem::new("delete", "Delete").destructive(true)),
        ))
        .child(example(
            "Groups, icons, and shortcuts",
            DropdownMenu::new("file", "File")
                .item(
                    MenuGroup::new([
                        MenuItem::new("rename", "Rename")
                            .icon(PENCIL)
                            .shortcut("F2"),
                        MenuItem::new("copy", "Copy").icon(COPY).shortcut("mod+c"),
                    ])
                    .label("Edit"),
                )
                .item(
                    MenuGroup::new([MenuItem::new("download", "Download").icon(DOWNLOAD)])
                        .label("Export"),
                )
                .item(MenuItem::new("delete", "Delete").destructive(true)),
        ))
        .child(example(
            "Submenu",
            DropdownMenu::new("share", "Share")
                .item(MenuItem::new("copy-link", "Copy link"))
                .item(MenuItem::new("export", "Export").submenu(formats()))
                .item(MenuItem::new("print", "Print")),
        ))
        .child(example("Checkbox items", columns(window, cx)))
        .child(example("Radio items", density(window, cx)))
        .child(wide_example(
            "In a table row",
            Table::new("files", "Files")
                .min_width(rems(20.))
                .column("File")
                .column(TableColumn::new("Actions").controls())
                .rows(2, |index, _, _| {
                    let file = ["report.pdf", "budget.csv"][index];
                    let button =
                        IconButton::new("actions", format!("Actions for {file}")).icon(Icon::new(ELLIPSIS));
                    TableRow::new().cell(file).cell(TableCell::element(
                        DropdownMenu::new(file, button)
                            .placement(Side::Left)
                            .item(MenuItem::new("download", "Download"))
                            .item(MenuItem::new("rename", "Rename")),
                    ))
                }),
        ))
        .child(example(
            "Placement",
            Inline::new().gap(Gap::Sm).children(
                [
                    ("Top", Side::Top),
                    ("Right", Side::Right),
                    ("Bottom", Side::Bottom),
                    ("Left", Side::Left),
                ]
                .map(|(label, side)| {
                    DropdownMenu::new(label, label)
                        .items(formats())
                        .placement(side)
                }),
            ),
        ))
        .child(example(
            "Sizes",
            Inline::new().gap(Gap::Sm).children(
                [
                    ("Small", Size::Sm),
                    ("Medium", Size::Md),
                    ("Large", Size::Lg),
                ]
                .map(|(label, size)| DropdownMenu::new(label, label).items(views()).size(size)),
            ),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(format!(
                    "{}, selected: {}",
                    if is_open { "Open" } else { "Closed" },
                    order.read(cx)
                )))
                .child(
                    DropdownMenu::new("sort", "Sort")
                        .open(is_open)
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .item(MenuItem::new("newest", "Newest"))
                        .item(MenuItem::new("oldest", "Oldest"))
                        .on_select(move |id, _, cx| order.write(cx, id.clone())),
                ),
        ))
        .child(example(
            "Trigger label",
            DropdownMenu::new(
                "people",
                Button::new("show", "2")
                    .variant(ButtonVariant::Secondary)
                    .accessibility_label("Show 2 people"),
            )
            .item(MenuItem::new("mira", "Mira"))
            .item(MenuItem::new("jonas", "Jonas")),
        ))
}

fn columns(window: &mut Window, cx: &mut App) -> Stack {
    let visible = window.use_keyed_state("columns", cx, |_, _| vec![SharedString::from("size")]);
    let shown = visible.read(cx).clone();
    let column = |id: &'static str, label: &'static str| {
        MenuItem::new(id, label)
            .checkbox(shown.iter().any(|column| column == id))
            .keep_open(true)
    };
    let text = if shown.is_empty() {
        "none".to_string()
    } else {
        shown.join(", ")
    };
    Stack::new()
        .gap(Gap::Sm)
        .align(Align::Center)
        .child(Text::new(format!("Visible columns: {text}")))
        .child(
            DropdownMenu::new("columns", "Columns")
                .item(column("size", "Size"))
                .item(column("owner", "Owner"))
                .on_select(move |id, _, cx| {
                    visible.update(cx, |visible, cx| {
                        let count = visible.len();
                        visible.retain(|column| column != id);
                        if visible.len() == count {
                            visible.push(id.clone());
                        }
                        cx.notify();
                    });
                }),
        )
}

fn density(window: &mut Window, cx: &mut App) -> Stack {
    let density = window.use_keyed_state("density", cx, |_, _| SharedString::from("compact"));
    let current = density.read(cx).clone();
    let item = |id: &'static str, label: &'static str| {
        MenuItem::new(id, label).radio(current.as_ref() == id)
    };
    Stack::new()
        .gap(Gap::Sm)
        .align(Align::Center)
        .child(Text::new(format!("Density: {current}")))
        .child(
            DropdownMenu::new("view", "View")
                .item(
                    MenuGroup::new([
                        item("compact", "Compact"),
                        item("comfortable", "Comfortable"),
                    ])
                    .label("Density"),
                )
                .on_select(move |id, _, cx| density.write(cx, id.clone())),
        )
}
