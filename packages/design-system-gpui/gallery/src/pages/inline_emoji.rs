use cofob_design_system::{Heading, InlineEmoji, Link, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::{fox, heart},
    example::{example, page},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            Text::new("The ")
                .child(InlineEmoji::new(fox(), "fox"))
                .child(" is in the garden."),
        ))
        .child(example(
            "Decorative",
            Heading::new("Fox ")
                .child(InlineEmoji::new(fox(), ""))
                .level(2),
        ))
        .child(example(
            "Text color",
            Text::new(
                Link::new("support", "Support the project")
                    .trailing(InlineEmoji::new(heart(), "").repaint(true)),
            ),
        ))
}
