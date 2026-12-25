use cofob_design_system::{Align, Button, Gap, Progress, Size, Stack};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let state = window.use_keyed_state("step", cx, |_, _| 1);
    let step = *state.read(cx);
    let setup = Stack::new()
        .gap(Gap::Sm)
        .align(Align::Start)
        .child(
            Progress::new("setup", "Setup")
                .value(f64::from(step))
                .max(5.)
                .value_label(format!("Step {step} of 5")),
        )
        .child(
            Button::new("next", "Next step")
                .size(Size::Sm)
                .on_click(move |_, _, cx| state.write(cx, step % 5 + 1)),
        );

    page(window, cx)
        .child(example(
            "Basic",
            column(0.).child(Progress::new("storage", "Storage used").value(42.)),
        ))
        .child(example(
            "Value label",
            column(0.).child(
                Progress::new("images", "Uploading images")
                    .value(3.)
                    .max(4.)
                    .value_label("3 of 4 files"),
            ),
        ))
        .child(example(
            "Indeterminate",
            column(0.).child(Progress::new("checks", "Running checks").show_value(false)),
        ))
        .child(example(
            "Animated",
            column(0.).child(
                Progress::new("backup", "Restoring the backup")
                    .value(60.)
                    .animated(true),
            ),
        ))
        .child(example("Controlled", column(0.).child(setup)))
}
