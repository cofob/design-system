use cofob_design_system::{Gap, Slider, SliderLayout, Stack, Text};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div, rems};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let size = window.use_keyed_state("size", cx, |_, _| 16.);
    let font_size = *size.read(cx);
    let saved = window.use_keyed_state("saved", cx, |_, _| 30.);
    let saved_brightness = *saved.read(cx);

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(Slider::new("volume", "Volume").default_value(40.)),
        ))
        .child(example(
            "Range and format",
            form().child(
                Slider::new("quality", "Image quality")
                    .default_value(80.)
                    .min(10.)
                    .max(100.)
                    .step(10.)
                    .format_value(|value| format!("{value}%"))
                    .hint("A lower quality makes smaller files."),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .child(
                        Slider::new("font-size", "Font size")
                            .min(12.)
                            .max(24.)
                            .value(font_size)
                            .on_value_change(move |value, _, cx| size.write(cx, value)),
                    )
                    .child(
                        div()
                            .text_size(rems(font_size as f32 / 16.))
                            .child("Field notes"),
                    ),
            ),
        ))
        .child(example(
            "Without the value",
            form().child(
                Slider::new("balance", "Balance")
                    .min(-1.)
                    .max(1.)
                    .step(0.1)
                    .show_value(false),
            ),
        ))
        .child(example(
            "In one line",
            form().child(
                Slider::new("opacity", "Opacity")
                    .default_value(80.)
                    .layout(SliderLayout::Inline),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                Slider::new("brightness", "Brightness")
                    .default_value(60.)
                    .disabled(true),
            ),
        ))
        .child(example(
            "End of a change",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        Slider::new("screen-brightness", "Screen brightness")
                            .default_value(30.)
                            .on_value_commit(move |value, _, cx| saved.write(cx, value)),
                    )
                    .child(Text::new(format!("Saved: {saved_brightness}"))),
            ),
        ))
}
