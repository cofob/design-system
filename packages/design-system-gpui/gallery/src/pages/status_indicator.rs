use cofob_design_system::{
    Gap, Stack, StatusIndicator, Table, TableCell, TableColumn, TableRow, Tone,
};
use gpui::{App, Div, ParentElement as _, Window, px};

use crate::example::{example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = Stack::new()
        .gap(Gap::Sm)
        .child(StatusIndicator::new("Paused"))
        .child(StatusIndicator::new("Selected").tone(Tone::Accent))
        .child(StatusIndicator::new("Maintenance").tone(Tone::Info))
        .child(StatusIndicator::new("Operational").tone(Tone::Success))
        .child(StatusIndicator::new("Degraded").tone(Tone::Warning))
        .child(StatusIndicator::new("Down").tone(Tone::Danger));

    page(window, cx)
        .child(example(
            "Basic",
            StatusIndicator::new("Operational").tone(Tone::Success),
        ))
        .child(example("Tones", tones))
        .child(example(
            "Animated",
            StatusIndicator::new("Live")
                .tone(Tone::Danger)
                .animated(true),
        ))
        .child(wide_example(
            "In a table",
            Table::new("services", "Services")
                .min_width(px(0.))
                .column(TableColumn::new("Service").row_header())
                .column("Status")
                .body(
                    [
                        ("Website", Tone::Success, "Operational"),
                        ("API", Tone::Warning, "Slow responses"),
                        ("Email", Tone::Danger, "Down"),
                    ]
                    .map(|(name, tone, status)| {
                        TableRow::new()
                            .cell(name)
                            .cell(TableCell::element(StatusIndicator::new(status).tone(tone)))
                    }),
                ),
        ))
}
