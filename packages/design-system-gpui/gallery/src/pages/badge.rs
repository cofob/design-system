use cofob_design_system::{
    Badge, BadgeVariant, Gap, Heading, HeadingSize, Inline, Size, Tone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = Inline::new()
        .gap(Gap::Sm)
        .child(Badge::new("Draft"))
        .child(Badge::new("New").tone(Tone::Accent))
        .child(Badge::new("Scheduled").tone(Tone::Info))
        .child(Badge::new("Published").tone(Tone::Success))
        .child(Badge::new("Outdated").tone(Tone::Warning))
        .child(Badge::new("Build failed").tone(Tone::Danger));
    let variants = Inline::new()
        .gap(Gap::Sm)
        .child(Badge::new("Soft").tone(Tone::Accent))
        .child(
            Badge::new("Solid")
                .tone(Tone::Accent)
                .variant(BadgeVariant::Solid),
        )
        .child(
            Badge::new("Outline")
                .tone(Tone::Accent)
                .variant(BadgeVariant::Outline),
        );
    let sizes = Inline::new()
        .gap(Gap::Sm)
        .child(Badge::new("Small").size(Size::Sm))
        .child(Badge::new("Medium"))
        .child(Badge::new("Large").size(Size::Lg));
    let heading = Inline::new()
        .gap(Gap::Sm)
        .child(Heading::new("Search").level(3).size(HeadingSize::Sm))
        .child(Badge::new("Beta").tone(Tone::Accent));

    page(window, cx)
        .child(example("Basic", Badge::new("Draft")))
        .child(example("Tones", tones))
        .child(example("Variants", variants))
        .child(example("Sizes", sizes))
        .child(example("In a heading", heading))
}
