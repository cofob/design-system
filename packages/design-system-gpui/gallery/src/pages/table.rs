use cofob_design_system::{
    Badge, Button, ButtonVariant, Density, DensityExt as _, Gap, Icon, IconButton, IconButtonSize,
    Size, Stack, Table, TableCell, TableColumn, TableHeaderTone, TableRow, TableSort,
    TableSortHeader, TableVerticalAlign, Text, TextTone, Tone,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div, rems};

use crate::{
    example::{page, wide_example},
    icons::TRASH_2,
};

/// Rows with a name and one value.
fn pairs<const N: usize>(rows: [(&'static str, &'static str); N]) -> Vec<TableRow> {
    rows.into_iter()
        .map(|(name, value)| TableRow::new().cell(name).cell(value))
        .collect()
}

fn name(label: &'static str) -> TableColumn {
    TableColumn::new(label).row_header()
}

fn files(order: &TableSort) -> Vec<(&'static str, u32)> {
    let mut files = vec![("notes.md", 12), ("photo.jpg", 840), ("report.pdf", 310)];
    if order.column == "size" {
        files.sort_by_key(|(_, size)| *size);
    }
    if order.descending {
        files.reverse();
    }
    files
}

fn branch(
    name: &'static str,
    status: &'static str,
    tone: Tone,
    label: &'static str,
) -> TableRow {
    TableRow::new()
        .cell(name)
        .cell(TableCell::element(Badge::new(status).tone(tone)))
        .cell(TableCell::element(
            IconButton::new("delete", label)
                .icon(Icon::new(TRASH_2))
                .size(IconButtonSize::Sm)
                .variant(ButtonVariant::Ghost),
        ))
}

fn service(name: &'static str, details: &'static str) -> TableRow {
    TableRow::new()
        .cell(TableCell::element(
            div()
                .child(Text::new(name).id(name))
                .child(
                    Text::new(details)
                        .id(details)
                        .size(Size::Sm)
                        .tone(TextTone::Muted),
                ),
        ))
        .cell(TableCell::element(
            Button::new("restart", "Restart")
                .accessibility_label(format!("Restart {name}"))
                .size(Size::Sm)
                .variant(ButtonVariant::Secondary),
        ))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let order = window.use_keyed_state("order", cx, |_, _| TableSort::ascending("name"));
    let sorted = files(order.read(cx));
    let queue = window.use_keyed_state("queue", cx, |_, _| None::<TableSort>);
    let queue_order = queue.read(cx).clone();
    let mut tasks = vec![("Import", 4), ("Backup", 12), ("Report", 1)];
    if let Some(order) = &queue_order {
        tasks.sort_by_key(|(_, minutes)| *minutes);
        if order.descending {
            tasks.reverse();
        }
    }
    let queue_reset = queue.clone();

    page(window, cx)
        .child(wide_example(
            "Basic",
            Table::new("sizes", "Package sizes")
                .column(name("Package"))
                .column("Size")
                .body(pairs([
                    ("CSS", "18 KB"),
                    ("React", "24 KB"),
                    ("Svelte", "21 KB"),
                ])),
        ))
        .child(wide_example(
            "Compact",
            Table::new("limits", "Server limits")
                .striped(false)
                .column(name("Limit"))
                .column("Value")
                .body(pairs([
                    ("Upload size", "5 MB"),
                    ("Requests per minute", "60"),
                ]))
                .density(Density::Compact),
        ))
        .child(wide_example(
            "Muted header",
            Table::new("regions", "Regions")
                .header_tone(TableHeaderTone::Muted)
                .column(name("Region"))
                .column("Latency")
                .body(pairs([("Europe", "24 ms"), ("Asia", "81 ms")])),
        ))
        .child(wide_example(
            "Caption",
            Table::new("invoice", "Invoice")
                .caption("Invoice for June")
                .column(name("Item"))
                .column("Price")
                .body(pairs([("Storage", "€12"), ("Traffic", "€4")])),
        ))
        .child(wide_example(
            "Numbers",
            Table::new("costs", "Costs")
                .min_width(rems(20.))
                .column(name("Item"))
                .column(TableColumn::new("Price").numeric())
                .body(pairs([("Storage", "€1,112.40"), ("Traffic", "€94.05")])),
        ))
        .child(wide_example(
            "Minimum width",
            Table::new("support", "Browser support")
                .min_width(rems(80.))
                .column(name("Feature"))
                .column("Chrome")
                .column("Edge")
                .column("Firefox")
                .column("Safari")
                .body([TableRow::new()
                    .cell("Popover")
                    .cell("114")
                    .cell("114")
                    .cell("125")
                    .cell("17")]),
        ))
        .child(wide_example(
            "Maximum height",
            Table::new("ports", "Ports")
                .max_height(rems(14.))
                .min_width(rems(20.))
                .column(name("Service"))
                .column(TableColumn::new("Port").numeric())
                .body(pairs([
                    ("SSH", "22"),
                    ("DNS", "53"),
                    ("HTTP", "80"),
                    ("HTTPS", "443"),
                    ("PostgreSQL", "5432"),
                    ("Redis", "6379"),
                    ("Prometheus", "9090"),
                ])),
        ))
        .child(wide_example(
            "Status and actions",
            Table::new("deployments", "Deployments")
                .vertical_align(TableVerticalAlign::Middle)
                .column(name("Branch"))
                .column("Status")
                .column("Actions")
                .body([
                    branch("main", "Live", Tone::Success, "Delete main"),
                    branch("search", "Failed", Tone::Danger, "Delete search"),
                ]),
        ))
        .child(wide_example(
            "Details and controls",
            Table::new("services", "Services")
                .min_width(rems(20.))
                .column(name("Service"))
                .column(TableColumn::new("Actions").controls())
                .body([
                    service("search", "Finds pages by their text"),
                    service("mail", "Sends the invoices"),
                ]),
        ))
        .child(wide_example(
            "Current row",
            Table::new("status", "Services")
                .min_width(rems(16.))
                .column(name("Service"))
                .column("Status")
                .body(
                    [
                        ("search", "Running"),
                        ("mail", "Degraded"),
                        ("images", "Running"),
                    ]
                    .map(|(name, status)| {
                        TableRow::new()
                            .cell(name)
                            .cell(status)
                            .current(name == "mail")
                    }),
                ),
        ))
        .child(wide_example(
            "Sorting",
            Table::new("files", "Files")
                .min_width(rems(20.))
                .default_sort(TableSort::ascending("name"))
                .on_sort_change(move |sort, _, cx| order.write(cx, sort.clone()))
                .column(TableSortHeader::new("name", "Name").row_header())
                .column(TableSortHeader::new("size", "Size").numeric())
                .body(sorted.into_iter().map(|(file, size)| {
                    TableRow::new().cell(file).cell(format!("{size} KB"))
                })),
        ))
        .child(wide_example(
            "Controlled sorting",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    Table::new("queue", "Queue")
                        .min_width(rems(20.))
                        .sort(queue_order)
                        .on_sort_change(move |sort, _, cx| queue.write(cx, Some(sort.clone())))
                        .column(name("Task"))
                        .column(TableSortHeader::new("minutes", "Minutes").numeric())
                        .body(tasks.into_iter().map(|(task, minutes)| {
                            TableRow::new().cell(task).cell(minutes.to_string())
                        })),
                )
                .child(
                    div().flex().child(
                        Button::new("queue-order", "Queue order")
                            .size(Size::Sm)
                            .variant(ButtonVariant::Secondary)
                            .on_click(move |_, _, cx| queue_reset.write(cx, None)),
                    ),
                ),
        ))
        .child(wide_example(
            "Many rows",
            Table::new("requests", "Requests")
                .max_height(rems(14.))
                .min_width(rems(20.))
                .column(name("Request"))
                .column(TableColumn::new("Duration").numeric())
                .rows(10_000, |index, _, _| {
                    TableRow::new()
                        .cell(format!("Request {}", index + 1))
                        .cell(format!("{} ms", 12 + index * 7 % 90))
                }),
        ))
}
