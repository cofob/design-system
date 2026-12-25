use cofob_design_system::{Gap, Size, Stack, Text, TimeField};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let reminder = window.use_keyed_state("reminder", cx, |_, _| SharedString::from("18:00"));
    let time = reminder.read(cx).clone();

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(TimeField::new("start-time").label("Start time")),
        ))
        .child(example(
            "Range and step",
            form().child(
                TimeField::new("appointment")
                    .label("Appointment")
                    .min("09:00")
                    .max("17:00")
                    .step(900)
                    .default_value("09:30")
                    .hint("From 9:00 to 17:00, every 15 minutes."),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                TimeField::new("closing")
                    .label("Closing time")
                    .default_value("07:00")
                    .error(Some("Enter a time after 8:00.")),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(TimeField::new("small").label("Small").size(Size::Sm))
                    .child(TimeField::new("medium").label("Medium").size(Size::Md))
                    .child(TimeField::new("large").label("Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        TimeField::new("reminder-time")
                            .label("Reminder")
                            .value(time.clone())
                            .on_value_change(move |value, _, cx| reminder.write(cx, value.clone())),
                    )
                    .child(Text::new(if time.is_empty() {
                        "No reminder".into()
                    } else {
                        format!("Every day at {time}")
                    })),
            ),
        ))
}
