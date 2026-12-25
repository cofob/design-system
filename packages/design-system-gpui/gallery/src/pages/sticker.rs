use cofob_design_system::{Inline, Sticker, Tone};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::fox,
    example::{example, page},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = [
        ("Draft", Tone::Neutral),
        ("Featured", Tone::Accent),
        ("Beta", Tone::Info),
        ("Shipped", Tone::Success),
        ("Unstable", Tone::Warning),
        ("Removed", Tone::Danger),
    ];
    let rotations = [-6, -3, 0, 3, 6];
    page(window, cx)
        .child(example("Basic", Sticker::new("New")))
        .child(example(
            "Tones",
            Inline::new().children(
                tones.map(|(label, tone)| Sticker::new(label).id(label).tone(tone)),
            ),
        ))
        .child(example(
            "Rotation",
            Inline::new().children(rotations.map(|degrees| {
                Sticker::new(degrees.to_string())
                    .id(("rotation", (degrees + 6) as usize))
                    .rotation(degrees as f32)
            })),
        ))
        .child(example("Image", Sticker::image(fox(), "A smiling fox")))
}
