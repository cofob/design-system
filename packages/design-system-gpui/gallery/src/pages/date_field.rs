use cofob_design_system::{DateField, Size, Stack};
use gpui::{App, Div, ParentElement as _, SharedString, Styled as _, Window};

use crate::example::{column, example, page, row};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let start = window.use_keyed_state("start", cx, |_, _| SharedString::from("2026-08-10"));
    let end = window.use_keyed_state("end", cx, |_, _| SharedString::from("2026-08-14"));
    let (check_in, check_out) = (start.read(cx).clone(), end.read(cx).clone());

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(DateField::new("start-date").label("Start date")),
        ))
        .child(example(
            "Range and hint",
            form().child(
                DateField::new("delivery")
                    .label("Delivery date")
                    .min("2026-08-03")
                    .max("2026-08-28")
                    .default_value("2026-08-10")
                    .hint("From 3 to 28 August 2026.")
                    .required(true),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                DateField::new("birthday")
                    .label("Date of birth")
                    .default_value("2030-01-01")
                    .error(Some("Enter a date in the past.")),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(DateField::new("small").label("Small").size(Size::Sm))
                    .child(DateField::new("medium").label("Medium").size(Size::Md))
                    .child(DateField::new("large").label("Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Start and end",
            form().child(
                row(12.)
                    .flex_nowrap()
                    .child(
                        DateField::new("check-in")
                            .label("Check-in")
                            .value(check_in.clone())
                            .on_value_change({
                                let end = end.clone();
                                move |value, _, cx| {
                                    start.write(cx, value.clone());
                                    // ISO dates have the order of their texts.
                                    if !end.read(cx).is_empty() && *end.read(cx) < *value {
                                        end.write(cx, value.clone());
                                    }
                                }
                            }),
                    )
                    .child(
                        DateField::new("check-out")
                            .label("Check-out")
                            .min(check_in)
                            .value(check_out)
                            .on_value_change(move |value, _, cx| end.write(cx, value.clone())),
                    ),
            ),
        ))
}
