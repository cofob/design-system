use cofob_design_system::{Sparkline, Table, TableCell, TableColumn, TableRow, Tone, length};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let requests = [12., 18., 15., 22., 19., 28., 34., 31., 42., 48.];
    let errors = [2., 3., 2., 5., 4., 9., 14., 11.];
    let load = [41., 43., 42., 44., 43., 42., 45., 43.];
    let temperature = [
        Some(18.),
        Some(19.),
        Some(21.),
        None,
        None,
        Some(24.),
        None,
        Some(23.),
        Some(22.),
        Some(20.),
    ];
    let pages = [
        ("Home", [20., 24., 22., 30., 36., 41.]),
        ("Blog", [33., 30., 31., 25., 22., 19.]),
    ];
    page(window, cx)
        .child(wide_example(
            "Basic",
            Sparkline::new(requests, "Requests: up from 12 to 48"),
        ))
        .child(wide_example(
            "Area and tone",
            Sparkline::new(errors, "Errors: up from 2 to 11")
                .tone(Tone::Danger)
                .area(true),
        ))
        .child(wide_example(
            "Fixed range",
            Sparkline::new(load, "CPU load: steady at 43%")
                .min(0.)
                .max(100.)
                .area(true),
        ))
        .child(wide_example(
            "Gaps",
            Sparkline::new(
                temperature,
                "Temperature: 18 to 24 °C, with missing values",
            ),
        ))
        .child(wide_example(
            "In a table",
            Table::new("views", "Page views")
                .column(TableColumn::new("Page").row_header())
                .column("Views")
                .column("This week")
                .body(pages.map(|(name, views)| {
                    let (first, last) = (views[0], views[views.len() - 1]);
                    let line = Sparkline::new(views, format!("From {first} to {last}")).id(name);
                    TableRow::new()
                        .cell(name)
                        .cell(last.to_string())
                        .cell(TableCell::element(div().w(length(96.)).child(line)))
                })),
        ))
}
