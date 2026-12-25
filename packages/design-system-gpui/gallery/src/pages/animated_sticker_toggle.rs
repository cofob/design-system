use cofob_design_system::{
    AnimatedSticker, AnimatedStickerToggle, Gap, Inline, Size, Stack, Text, animated_stickers,
    set_animated_stickers,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::{
    drawings::mouse,
    example::{example, page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let enabled = animated_stickers(cx);
    let mouse = mouse(cx);
    page(window, cx)
        .child(example("Basic", AnimatedStickerToggle::new("basic")))
        .child(example(
            "Label and description",
            AnimatedStickerToggle::new("label")
                .label("Play stickers")
                .description("Turn this off to show the first frame."),
        ))
        .child(example(
            "Sizes",
            Inline::new()
                .child(AnimatedStickerToggle::new("sm").label("Small").size(Size::Sm))
                .child(AnimatedStickerToggle::new("md").label("Medium"))
                .child(AnimatedStickerToggle::new("lg").label("Large").size(Size::Lg)),
        ))
        .child(example(
            "With a sticker",
            div()
                .flex()
                .flex_col()
                .items_center()
                .gap_4()
                .child(AnimatedSticker::new(mouse, "A mouse moves its ears"))
                .child(AnimatedStickerToggle::new("mouse").label("Animate the mouse")),
        ))
        .child(wide_example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    AnimatedStickerToggle::new("controlled")
                        .label("Sticker motion")
                        .enabled(enabled)
                        .on_enabled_change(|enabled, _, cx| set_animated_stickers(enabled, cx)),
                )
                .child(Text::new(if enabled { "On" } else { "Off" })),
        ))
}
