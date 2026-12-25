use cofob_design_system::{
    Button, Checkbox, Density, DensityExt as _, Combobox, ComboboxState, DateField, FieldLayout, FieldRow, NumberField, Panel, Select, Size, Slider, TimeField, Fieldset, Form, Switch, TextField, Textarea, TextareaState,
};
use gpui::{IntoElement, App, Div, ParentElement as _, Window};

use crate::example::{column, example, page, text, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let name = text("name", "Kitchen", window, cx);
    let address = text("address", "guide", window, cx);
    let email = text("email", "ada@", window, cx);
    let summary = window.use_keyed_state("summary", cx, |window, cx| {
        TextareaState::new(window, cx).max_length(160, cx)
    });
    let language = window.use_keyed_state("language", cx, |window, cx| {
        ComboboxState::new(window, cx).options([("de", "German"), ("en", "English")])
    });
    let company = text("company", "", window, cx);
    let street = text("street", "", window, cx);
    let city = text("city", "", window, cx);

    page(window, cx)
        .child(wide_example(
            "Basic",
            FieldLayout::new("basic")
                .child(TextField::new(&name).label("Name"))
                .child(
                    Select::new("room-type")
                        .label("Room type")
                        .options([("living", "Living"), ("storage", "Storage")])
                        .default_value("living"),
                )
                .child(
                    NumberField::new("windows")
                        .label("Windows")
                        .default_value(2.)
                        .min(0.),
                )
                .child(Switch::new("heating", "Heating").default_checked(true)),
        ))
        .child(wide_example(
            "Label width",
            FieldLayout::new("label-width")
                .label_width(5. * 16.)
                .child(DateField::new("date").label("Date").default_value("2026-08-01"))
                .child(TimeField::new("time").label("Time").default_value("09:30")),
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
                    Combobox::new(&language)
                        .label("Language")
                        .hint("The language of the text."),
                )
                .child(
                    Textarea::new(&summary)
                        .label("Summary")
                        .hint("For search results.")
                        .show_count(true),
                )
                .child(
                    Checkbox::new("rules", "I read the rules")
                        .error(Some("Read the rules first.")),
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
        .child(example(
            "Property panel",
            column(0.).child(Panel::new("text-box")
                    .title("Text box")
                    .child(properties())
                    .density(Density::Dense)),
        ))
}

fn properties() -> impl IntoElement {
    let size = |id, name, value| {
        NumberField::new(id)
            .accessibility_label(name)
            .default_value(value)
            .size(Size::Sm)
    };
    FieldLayout::new("properties")
        .child(
            FieldRow::new("size", "Size")
                .child(size("width", "Width", 320.))
                .child(size("height", "Height", 80.)),
        )
        .child(
            Select::new("align")
                .label("Align")
                .size(Size::Sm)
                .options([("start", "Start")])
                .default_value("start"),
        )
        .child(Slider::new("opacity", "Opacity").default_value(80.))
        .child(Slider::new("shadow", "Shadow").default_value(5.))
        .child(
            FieldRow::new("state", "State")
                .child(
                    Checkbox::new("visible", "Visible")
                        .size(Size::Sm)
                        .default_checked(true),
                )
                .child(Checkbox::new("locked", "Locked").size(Size::Sm)),
        )
}
