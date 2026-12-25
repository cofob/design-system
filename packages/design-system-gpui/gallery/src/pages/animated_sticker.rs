use cofob_design_system::{AnimatedSticker, StickerPlayback};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::mouse,
    example::{example, page},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let mouse = mouse(cx);
    page(window, cx)
        .child(example(
            "Basic",
            AnimatedSticker::new(mouse.clone(), "A mouse moves its ears"),
        ))
        .child(example(
            "First frame only",
            AnimatedSticker::new(mouse, "A mouse").playback(StickerPlayback::Static),
        ))
}
