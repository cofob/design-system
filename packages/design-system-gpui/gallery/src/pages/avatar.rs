use cofob_design_system::{Avatar, Gap, Inline, Size, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page, portrait};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let sizes = Inline::new()
        .gap(Gap::Sm)
        .child(Avatar::new("Ada Lovelace").size(Size::Sm))
        .child(Avatar::new("Alan Turing"))
        .child(Avatar::new("Radia Perlman").size(Size::Lg));
    let with_name = Inline::new()
        .gap(Gap::Sm)
        .child(Avatar::new("Mira Novak").alt(""))
        .child(Text::new("Mira Novak"));
    let badges = Inline::new()
        .child(
            Avatar::new("Fox")
                .image(portrait())
                .badge(4)
                .badge_label("4 unread messages"),
        )
        .child(
            Avatar::new("Ada Lovelace")
                .badge(true)
                .badge_label("online"),
        );

    page(window, cx)
        .child(example(
            "Basic",
            Avatar::new("Fox").image(portrait()).alt("Portrait of Fox"),
        ))
        .child(example("Initials", Avatar::new("Grace Hopper")))
        .child(example("Sizes", sizes))
        .child(example("Next to a name", with_name))
        .child(example("Count and dot", badges))
}
