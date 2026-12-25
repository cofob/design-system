use cofob_design_system::{Meter, Stack};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let disk = |name: &'static str, used: f64| {
        Meter::new(name, name, used)
            .max(500.)
            .low(350.)
            .high(450.)
            .optimum(0.)
            .value_label(format!("{used} of 500 GB"))
    };
    let thresholds = Stack::new()
        .child(disk("Backups", 120.))
        .child(disk("Media", 390.))
        .child(disk("Database", 470.));

    page(window, cx)
        .child(example(
            "Basic",
            column(0.).child(Meter::new("memory", "Memory", 62.)),
        ))
        .child(example("Thresholds", column(0.).child(thresholds)))
        .child(example(
            "Without marks",
            column(0.).child(
                Meter::new("cache", "Cache", 64.)
                    .low(70.)
                    .high(90.)
                    .optimum(0.)
                    .show_thresholds(false),
            ),
        ))
        .child(example(
            "Range",
            column(0.).child(
                Meter::new("temperature", "Room temperature", 21.)
                    .min(10.)
                    .max(30.)
                    .value_label("21 °C"),
            ),
        ))
        .child(example(
            "Bar only",
            column(0.).child(
                Meter::new("battery", "Battery", 80.)
                    .show_label(false)
                    .show_value(false),
            ),
        ))
}
