use cofob_design_system::{Button, Checkbox, CheckboxGroup, Choice, Gap, Stack, Text, TextField};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let columns = window.use_keyed_state("columns", cx, |_, _| {
        vec![SharedString::from("author"), "date".into()]
    });
    let visible = columns.read(cx).clone();
    let toppings = window.use_keyed_state("toppings", cx, |_, _| Vec::<SharedString>::new());
    let selected = toppings.read(cx).clone();
    let error = window.use_keyed_state("error", cx, |_, _| None::<SharedString>);
    let toppings_error = error.read(cx).clone();
    let other = text("other-allergies", "", window, cx);
    let form = || column(0.);

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                CheckboxGroup::new("channels", "Notifications")
                    .options([("email", "Email"), ("push", "Push"), ("sms", "SMS")])
                    .default_value(["email"]),
            ),
        ))
        .child(example(
            "Descriptions",
            form().child(
                CheckboxGroup::new("scopes", "Token access")
                    .description("You can change this later.")
                    .options([
                        Choice::new("read", "Read").description("List and download files."),
                        Choice::new("write", "Write").description("Upload and delete files."),
                    ]),
            ),
        ))
        .child(example(
            "Horizontal",
            form().child(
                CheckboxGroup::new("days", "Days")
                    .horizontal()
                    .options([("mon", "Mon"), ("wed", "Wed"), ("fri", "Fri")]),
            ),
        ))
        .child(example(
            "Columns",
            form().child(
                CheckboxGroup::new("regions", "Regions")
                    .min_column_width(128.)
                    .options([
                        ("amsterdam", "Amsterdam"),
                        ("frankfurt", "Frankfurt"),
                        ("helsinki", "Helsinki"),
                        ("singapore", "Singapore"),
                        ("sydney", "Sydney"),
                        ("tokyo", "Tokyo"),
                    ]),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                Stack::new()
                    .child(
                        CheckboxGroup::new("formats", "Export")
                            .options([("csv", "CSV"), ("json", "JSON")])
                            .default_value(["csv"])
                            .disabled(true),
                    )
                    .child(CheckboxGroup::new("addons", "Add-ons").options([
                        Choice::new("backup", "Backups"),
                        Choice::new("support", "Support").disabled(true),
                    ])),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        CheckboxGroup::new("table-columns", "Columns")
                            .options([("author", "Author"), ("date", "Date"), ("size", "Size")])
                            .value(visible.clone())
                            .on_value_change(move |value, _, cx| columns.write(cx, value.to_vec())),
                    )
                    .child(Text::new(if visible.is_empty() {
                        "Visible: none".into()
                    } else {
                        format!("Visible: {}", visible.join(", "))
                    })),
            ),
        ))
        .child(example(
            "Validation on submit",
            form().child(
                Stack::new()
                    .child(
                        CheckboxGroup::new("pizza", "Toppings")
                            .options([("cheese", "Cheese"), ("olives", "Olives")])
                            .error(toppings_error)
                            .value(selected.clone())
                            .on_value_change(move |value, _, cx| {
                                toppings.write(cx, value.to_vec());
                            }),
                    )
                    .child(Button::new("order", "Order").on_click(move |_, _, cx| {
                        let missing = selected.is_empty();
                        error.write(cx, missing.then(|| "Select at least one topping.".into()));
                    })),
            ),
        ))
        .child(example(
            "Custom options",
            form().child(
                CheckboxGroup::new("allergies", "Allergies")
                    .child(Checkbox::new("nuts", "Nuts"))
                    .child(Checkbox::new("milk", "Milk"))
                    .child(
                        TextField::new(&other)
                            .accessibility_label("Other allergies")
                            .placeholder("Other"),
                    ),
            ),
        ))
}
