use cofob_design_system::{
    Button, FieldLayout, Fieldset, Form, Switch, TextField, Textarea, TextareaState,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, text, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let name = text("name", "Kitchen", window, cx);
    let address = text("address", "guide", window, cx);
    let email = text("email", "ada@", window, cx);
    let summary = window.use_keyed_state("summary", cx, |window, cx| {
        TextareaState::new(window, cx).max_length(160, cx)
    });
    let company = text("company", "", window, cx);
    let street = text("street", "", window, cx);
    let city = text("city", "", window, cx);

    page(window, cx)
        .child(wide_example(
            "Basic",
            FieldLayout::new("basic")
                .child(TextField::new(&name).label("Name"))
                .child(Switch::new("heating", "Heating").default_checked(true)),
        ))
        .child(wide_example(
            "Hints and errors",
            FieldLayout::new("messages")
                .child(
                    TextField::new(&address)
                        .label("Address")
                        .hint("Part of the URL."),
                )
                .child(
                    TextField::new(&email)
                        .label("Email")
                        .error(Some("Enter an email address.")),
                )
                .child(
                    Textarea::new(&summary)
                        .label("Summary")
                        .hint("For search results.")
                        .show_count(true),
                ),
        ))
        .child(wide_example(
            "In a form",
            Form::new("form").on_submit(|_, _| {}).child(
                FieldLayout::new("form-layout")
                    .child(TextField::new(&company).label("Company").required(true))
                    .child(
                        Fieldset::new("invoice", "Invoice address")
                            .child(TextField::new(&street).label("Street"))
                            .child(TextField::new(&city).label("City")),
                    )
                    .child(Button::new("save", "Save")),
            ),
        ))
}
