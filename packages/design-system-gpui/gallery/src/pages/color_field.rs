use cofob_design_system::{length, 
    Button, ColorField, ColorFieldLabels, Form, Gap, Size, Stack, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Styled as _, Window, div};

use crate::example::{column, example, page, row};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let color = window.use_keyed_state("color", cx, |_, _| SharedString::from("#7c3aed"));
    let saved = window.use_keyed_state("saved", cx, |_, _| SharedString::from("#7c3aed"));
    let (current, last) = (color.read(cx).clone(), saved.read(cx).clone());

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                ColorField::new("accent")
                    .label("Accent")
                    .default_value("#0ea5e9"),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new().children(
                    [
                        ("small", "Small", Size::Sm, "#16a34a"),
                        ("medium", "Medium", Size::Md, "#ca8a04"),
                        ("large", "Large", Size::Lg, "#dc2626"),
                    ]
                    .map(|(id, label, size, color)| {
                        ColorField::new(id)
                            .label(label)
                            .size(size)
                            .default_value(color)
                    }),
                ),
            ),
        ))
        .child(example(
            "Hint, error, and disabled",
            form().child(
                Stack::new()
                    .child(
                        ColorField::new("border")
                            .label("Border")
                            .hint("Leave it empty for no border."),
                    )
                    .child(
                        ColorField::new("text")
                            .label("Text")
                            .default_value("#d4d4d8")
                            .error(Some("The contrast with the background is too low.")),
                    )
                    .child(
                        ColorField::new("background")
                            .label("Background")
                            .default_value("#fafafa")
                            .disabled(true),
                    ),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        ColorField::new("label-color")
                            .label("Label color")
                            .value(current.clone())
                            .on_value_change(move |value, _, cx| color.write(cx, value.clone()))
                            .on_value_commit(move |value, _, cx| saved.write(cx, value.clone())),
                    )
                    .child(Text::new(format!("Current: {current}. Saved: {last}"))),
            ),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("brand")
                    .on_submit(|_, _| {})
                    .child(
                        ColorField::new("brand-color")
                            .label("Brand color")
                            .required(true),
                    )
                    .child(Button::new("save", "Save")),
            ),
        ))
        .child(example(
            "In a row",
            row(16.).child("Visitors").child(
                div().w(length(128.)).child(
                    ColorField::new("visitors")
                        .accessibility_label("Visitors")
                        .labels(ColorFieldLabels {
                            picker: "Choose a color",
                            ..Default::default()
                        })
                        .size(Size::Sm)
                        .default_value("#0284c7"),
                ),
            ),
        ))
}
