use cofob_design_system::{
    Gap, Heading, HeadingSize, Link, NarrowSide, SidePosition, Split, Stack, Text, TextTone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{card, description, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let pages = Stack::new()
        .list("settings", "Settings")
        .gap(Gap::Sm)
        .child(Link::new("profile", "Profile"))
        .child(Link::new("security", "Security"))
        .child(Link::new("billing", "Billing"));
    let basic = Split::new("basic", pages)
        .child(Heading::new("Profile").size(HeadingSize::Lg))
        .child(Text::new("Other users see your name and photo."));
    let details = Stack::new()
        .child(description("Customer", Text::new("Anna Berg")))
        .child(description("Total", Text::new("€48")));
    let end = Split::new("end", details)
        .side_position(SidePosition::End)
        .side_width(256.)
        .child(card("Two books and a notebook."));
    let author = Text::new("Written by Ada in May").tone(TextTone::Muted);
    let narrow = Split::new("narrow", author)
        .narrow_side(NarrowSide::Hidden)
        .side_position(SidePosition::End)
        .child(Text::new("The old printer works again. It needed a new belt."));
    let gap = Split::new("gap", card("Folders"))
        .gap(Gap::Sm)
        .child(card("Messages"));

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("Details at the end", end))
        .child(example("Hidden in a narrow window", narrow))
        .child(example("Gap", gap))
}
