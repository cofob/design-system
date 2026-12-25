use cofob_design_system::{Gap, Heading, HeadingSize, Stack, Text, TextTone, length};
use gpui::{App, Div, ParentElement as _, Styled as _, Window};

use crate::example::{card_with, example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let levels = Stack::new()
        .gap(Gap::Sm)
        .child(Heading::new("Level 1").level(1))
        .child(Heading::new("Level 2").level(2))
        .child(Heading::new("Level 3").level(3))
        .child(Heading::new("Level 4").level(4))
        .child(Heading::new("Level 5").level(5))
        .child(Heading::new("Level 6").level(6));
    let sizes = Stack::new()
        .gap(Gap::Sm)
        .child(Heading::new("Small").size(HeadingSize::Sm))
        .child(Heading::new("Medium").size(HeadingSize::Md))
        .child(Heading::new("Large").size(HeadingSize::Lg))
        .child(Heading::new("Extra large").size(HeadingSize::Xl))
        .child(Heading::new("2x large").size(HeadingSize::Xl2));
    let lines = Heading::new("Moving a photo archive of twenty years from old disks to a new server")
        .size(HeadingSize::Lg)
        .lines(2)
        .max_w(length(320.));
    let card = card_with()
        .child(Heading::new("Version 2.1").level(3).size(HeadingSize::Sm))
        .child(Text::new("Fixes keyboard focus in the menu.").tone(TextTone::Muted));

    page(window, cx)
        .child(example("Basic", Heading::new("Release notes")))
        .child(wide_example("Levels", levels))
        .child(wide_example("Sizes", sizes))
        .child(example("Number of lines", lines))
        .child(wide_example("In a card", card))
}
