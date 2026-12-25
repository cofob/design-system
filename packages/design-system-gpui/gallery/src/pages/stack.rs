use cofob_design_system::{Align, Card, CardPadding, Gap, Grid, Inline, Stack, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let card = |text: &'static str| Card::new().padding(CardPadding::Sm).child(text);
    let basic = Stack::new()
        .child(card("Draft the note"))
        .child(card("Check the links"))
        .child(card("Publish"));
    let gap = |gap, name: &'static str| {
        Stack::new()
            .gap(gap)
            .child(card(name))
            .child(card(name))
    };
    let gaps = Inline::new()
        .align(Align::Start)
        .gap(Gap::Lg)
        .child(gap(Gap::None, "None"))
        .child(gap(Gap::Xs, "Extra small"))
        .child(gap(Gap::Sm, "Small"))
        .child(gap(Gap::Md, "Medium"))
        .child(gap(Gap::Lg, "Large"))
        .child(gap(Gap::Xl, "Extra large"));
    let align = |align, name: &'static str| {
        Stack::new()
            .align(align)
            .gap(Gap::Sm)
            .child(card(name))
            .child(card("Short"))
    };
    let alignment = Grid::new("alignment")
        .columns(4)
        .min_column_width(128.)
        .child(align(Align::Start, "Start"))
        .child(align(Align::Center, "Center"))
        .child(align(Align::End, "End"))
        .child(align(Align::Stretch, "Stretch"));
    let list = Stack::new()
        .list("steps", "Steps")
        .gap(Gap::Sm)
        .child(Text::new("Read the contract"))
        .child(Text::new("Sign the contract"))
        .child(Text::new("Send the contract"));

    page(window, cx)
        .child(wide_example("Basic", basic))
        .child(example("Gap", gaps))
        .child(wide_example("Alignment", alignment))
        .child(wide_example("List", list))
}
