use cofob_design_system::{length, 
    Align, Button, ButtonVariant, Density, DensityExt as _, Form, Gap, Icon, NumberField, Size,
    Stack, Text, Theme, color,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::{
    example::{column, example, page, row},
    icons,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let sizes = window.use_keyed_state("sizes", cx, |_, _| vec![12., 16., 20.]);
    let layers = sizes.read(cx).clone();
    let nights = window.use_keyed_state("nights", cx, |_, _| Some(3.));
    let count = *nights.read(cx);
    let radius = window.use_keyed_state("radius", cx, |_, _| 8.);
    let corner = *radius.read(cx);
    let history = window.use_keyed_state("history", cx, |_, _| vec![8.]);
    let changes = history.read(cx).len() - 1;

    let palette = Theme::current(window, cx).palette;
    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(NumberField::new("guests").label("Guests").default_value(2.)),
        ))
        .child(example(
            "Range and hint",
            form().child(
                NumberField::new("port")
                    .label("Port")
                    .hint("From 1024 to 65535.")
                    .min(1024.)
                    .max(65535.)
                    .default_value(8080.),
            ),
        ))
        .child(example(
            "Step",
            form().child(
                Stack::new()
                    .child(
                        NumberField::new("opacity")
                            .label("Opacity")
                            .min(0.)
                            .max(1.)
                            .step(0.1)
                            .default_value(0.5),
                    )
                    .child(
                        NumberField::new("weight")
                            .label("Weight, kg")
                            .min(0.)
                            .any_step()
                            .default_value(2.35),
                    ),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new().children(
                    [
                        ("small", "Small", Size::Sm),
                        ("medium", "Medium", Size::Md),
                        ("large", "Large", Size::Lg),
                    ]
                    .map(|(id, label, size)| {
                        NumberField::new(id)
                            .label(label)
                            .size(size)
                            .default_value(1.)
                    }),
                ),
            ),
        ))
        .child(example(
            "Error and disabled",
            form().child(
                Stack::new()
                    .child(
                        NumberField::new("copies")
                            .label("Copies")
                            .error(Some("Enter the number of copies.")),
                    )
                    .child(
                        NumberField::new("seats")
                            .label("Seats")
                            .default_value(5.)
                            .disabled(true),
                    ),
            ),
        ))
        .child(example(
            "Unit",
            form().child(
                Stack::new()
                    .child(
                        NumberField::new("angle")
                            .label("Angle")
                            .unit("°")
                            .step(15.)
                            .default_value(45.),
                    )
                    .child(
                        NumberField::new("width")
                            .label("Width")
                            .leading(Icon::new(icons::MOVE_HORIZONTAL).size(16.))
                            .unit("mm")
                            .show_step_buttons(false)
                            .default_value(210.),
                    ),
            ),
        ))
        .child(example(
            "Drag to change",
            form().child(
                NumberField::new("blur")
                    .label("Blur")
                    .hint("Drag the label. Shift is faster.")
                    .unit("px")
                    .scrub(true)
                    .min(0.)
                    .default_value(12.),
            ),
        ))
        .child(example(
            "Calculations",
            form().child(
                NumberField::new("column-width")
                    .label("Column width")
                    .hint("Type 960/7 and press Enter.")
                    .unit("px")
                    .calculate(true)
                    .maximum_fraction_digits(2)
                    .min(0.)
                    .default_value(320.),
            ),
        ))
        .child(example(
            "Different values",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        NumberField::new("font-size")
                            .label("Font size of 3 layers")
                            .min(1.)
                            .value(Some(layers[0]))
                            .mixed(layers.iter().any(|size| *size != layers[0]))
                            .mixed_label("Different sizes")
                            .on_value_change(move |size, _, cx| {
                                if let Some(size) = size {
                                    sizes.write(cx, vec![size; 3]);
                                }
                            }),
                    )
                    .child(Text::new(format!(
                        "Layers: {}, {}, {}",
                        layers[0], layers[1], layers[2]
                    ))),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        NumberField::new("nights")
                            .label("Nights")
                            .min(1.)
                            .value(count)
                            .on_value_change(move |value, _, cx| nights.write(cx, value)),
                    )
                    .child(Text::new(format!(
                        "Total: €{}",
                        count.unwrap_or_default() * 80.
                    ))),
            ),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("donation")
                    .on_submit(|_, _| {})
                    .child(
                        NumberField::new("amount")
                            .label("Amount, €")
                            .min(5.)
                            .step(5.)
                            .required(true),
                    )
                    .child(Button::new("donate", "Donate")),
            ),
        ))
        .child(example(
            "In a row",
            row(16.).child("Notebook").child(
                div().w(length(128.)).child(
                    NumberField::new("quantity")
                        .accessibility_label("Notebook quantity")
                        .decrement_label("Remove one")
                        .increment_label("Add one")
                        .size(Size::Sm)
                        .min(0.)
                        .default_value(1.),
                ),
            ),
        ))
        .child(example(
            "Undo history",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .align(Align::Start)
                    .child(
                        NumberField::new("radius")
                            .label("Radius")
                            .unit("px")
                            .scrub(true)
                            .min(0.)
                            .max(60.)
                            .value(Some(corner))
                            .on_value_change({
                                let radius = radius.clone();
                                move |value, _, cx| radius.write(cx, value.unwrap_or_default())
                            })
                            .on_value_commit({
                                let history = history.clone();
                                move |value, _, cx| {
                                    history.update(cx, |history, cx| {
                                        history.push(value.unwrap_or_default());
                                        cx.notify();
                                    });
                                }
                            }),
                    )
                    .child(
                        div()
                            .size(length(120.))
                            .border_2()
                            .border_color(color(palette.text))
                            .rounded(length(corner as f32)),
                    )
                    .child(
                        Button::new("undo", format!("Undo ({changes})"))
                            .variant(ButtonVariant::Secondary)
                            .disabled(changes == 0)
                            .on_click(move |_, _, cx| {
                                history.update(cx, |history, _| history.pop());
                                let last = history.read(cx).last().copied();
                                radius.write(cx, last.unwrap_or_default());
                            }),
                    ),
            ),
        ))
        .child(example(
            "In a property panel",
            div()
                .flex()
                .gap(length(4.))
                .w(length(256.))
                .children(
                    [("X", 1.25), ("Y", -12.5), ("Z", 0.)].map(|(axis, value)| {
                        div().flex_1().min_w_0().child(
                            NumberField::new(axis)
                                .accessibility_label(format!("Position {axis}"))
                                .size(Size::Sm)
                                .leading(axis)
                                .unit("m")
                                .show_step_buttons(false)
                                .scrub(true)
                                .calculate(true)
                                .step(0.1)
                                .maximum_fraction_digits(3)
                                .default_value(value),
                        )
                    }),
                )
                .density(Density::Dense),
        ))
}
