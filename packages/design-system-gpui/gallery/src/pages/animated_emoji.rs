use cofob_design_system::{AnimatedEmoji, Heading, Link, StickerPlayback, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::beating_heart,
    example::{example, page},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let heart = beating_heart(cx);
    page(window, cx)
        .child(example(
            "Basic",
            Text::new("Thank you ").child(AnimatedEmoji::new(heart.clone(), "heart")),
        ))
        .child(example(
            "Text color",
            Text::new(
                Link::new("support", "Support the project")
                    .trailing(AnimatedEmoji::new(heart.clone(), "").repaint(true)),
            ),
        ))
        .child(example(
            "Decorative",
            Heading::new("Favorites ")
                .child(AnimatedEmoji::new(heart.clone(), "").repaint(true))
                .level(2),
        ))
        .child(example(
            "First frame only",
            Text::new("12 likes ").child(
                AnimatedEmoji::new(heart.clone(), "heart")
                    .playback(StickerPlayback::Static)
                    .repaint(true),
            ),
        ))
        .child(example(
            "Size",
            AnimatedEmoji::new(heart, "heart").size(48.).repaint(true),
        ))
}
