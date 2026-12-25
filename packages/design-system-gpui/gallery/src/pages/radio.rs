use cofob_design_system::{Gap, Inline, Radio, RadioGroup, Size, Text, TextTone};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let mut radio = |group: &'static str, first: &'static str| {
        let state = window.use_keyed_state(group, cx, |_, _| first);
        let current = *state.read(cx);
        move |value: &'static str, label: &'static str| {
            let state = state.clone();
            Radio::new(SharedString::from(format!("{group}-{value}")), label)
                .checked(value == current)
                .on_checked_change(move |_, _, cx| state.write(cx, value))
        }
    };
    let format = radio("format", "csv");
    let view = radio("view", "day");
    let billing = radio("billing", "monthly");
    let size = radio("size", "");
    let current_view = *window.use_keyed_state("view", cx, |_, _| "day").read(cx);

    page(window, cx)
        .child(example(
            "Basic",
            column(0.).child(
                RadioGroup::new("export", "Export format")
                    .child(format("csv", "CSV"))
                    .child(format("json", "JSON").description("Keeps nested data.")),
            ),
        ))
        .child(example(
            "Controlled",
            Inline::new()
                .child(view("day", "Day"))
                .child(view("week", "Week"))
                .child(Text::new(format!("View: {current_view}")).tone(TextTone::Muted)),
        ))
        .child(example(
            "Two texts in the label",
            column(0.).child(
                RadioGroup::new("billing-group", "Billing")
                    .child(billing("monthly", "Monthly"))
                    .child(billing("yearly", "Yearly ").child("(save 20%)")),
            ),
        ))
        .child(example(
            "Sizes",
            Inline::new()
                .gap(Gap::Lg)
                .child(size("sm", "Small").size(Size::Sm))
                .child(size("md", "Medium").size(Size::Md))
                .child(size("lg", "Large").size(Size::Lg)),
        ))
}
