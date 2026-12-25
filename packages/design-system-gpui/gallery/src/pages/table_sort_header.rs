use cofob_design_system::{Table, TableColumn, TableRow, TableSort, TableSortHeader};
use gpui::{App, Div, ParentElement as _, Window, rems};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let order = window.use_keyed_state("order", cx, |_, _| TableSort::ascending("name"));
    let mut files = vec![("notes.md", 12), ("photo.jpg", 840), ("report.pdf", 310)];
    if order.read(cx).column == "size" {
        files.sort_by_key(|(_, size)| *size);
    }
    if order.read(cx).descending {
        files.reverse();
    }
    let newest_first = window.use_keyed_state("newest", cx, |_, _| true);
    let mut releases = vec![
        ("1.10", "2 November 2026"),
        ("1.9", "20 June 2026"),
        ("1.2", "9 December 2025"),
    ];
    if !newest_first.read(cx) {
        releases.reverse();
    }

    page(window, cx)
        .child(wide_example(
            "Basic",
            Table::new("files", "Files")
                .min_width(rems(20.))
                .default_sort(TableSort::ascending("name"))
                .on_sort_change(move |sort, _, cx| order.write(cx, sort.clone()))
                .column(TableSortHeader::new("name", "Name").row_header())
                .column(TableSortHeader::new("size", "Size").numeric())
                .body(files.into_iter().map(|(file, size)| {
                    TableRow::new().cell(file).cell(format!("{size} KB"))
                })),
        ))
        .child(wide_example(
            "Dates",
            Table::new("releases", "Releases")
                .min_width(rems(20.))
                .default_sort(TableSort::descending("date"))
                .on_sort_change(move |sort, _, cx| newest_first.write(cx, sort.descending))
                .column(TableColumn::new("Version").row_header())
                .column(TableSortHeader::new("date", "Date"))
                .body(
                    releases
                        .into_iter()
                        .map(|(version, date)| TableRow::new().cell(version).cell(date)),
                ),
        ))
}
