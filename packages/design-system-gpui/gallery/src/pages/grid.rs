use cofob_design_system::{Align, Button, ButtonVariant, Card, Gap, Grid, Heading, HeadingSize, Text};
use gpui::{App, Div, ParentElement as _, Window, div};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let card = |text: &'static str| Card::new().child(text);
    let basic = Grid::new("entries")
        .columns(3)
        .child(card("Drafts"))
        .child(card("Published"))
        .child(card("Archived"));
    let column_width = Grid::new("months")
        .min_column_width(128.)
        .child(card("January"))
        .child(card("February"))
        .child(card("March"))
        .child(card("April"));
    let list = Grid::new("packages")
        .list("Packages")
        .columns(2)
        .gap(Gap::Sm)
        .child(card("CSS"))
        .child(card("React"))
        .child(card("Svelte"))
        .child(card("Stickers"));
    let alignment = Grid::new("version")
        .columns(2)
        .align(Align::Center)
        .child(
            Card::new()
                .child(Heading::new("Version 2.1").level(3).size(HeadingSize::Sm))
                .child(Text::new(
                    "Fixes keyboard focus in the menu and adds a file upload.",
                )),
        )
        .child(div().child(Button::new("more", "Read more").variant(ButtonVariant::Secondary)));

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("Column width", column_width))
        .child(example("List", list))
        .child(example("Alignment", alignment))
}
