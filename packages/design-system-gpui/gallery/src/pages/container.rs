use cofob_design_system::{Container, ContainerSize, Gap, Heading, Stack, Text};
use gpui::{App, Div, ParentElement as _, Styled as _, Window};

use crate::example::{card, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Container::new()
        .child(Heading::new("Projects").mb_2())
        .child(Text::new("Open source tools and libraries."));
    let sizes = Stack::new()
        .gap(Gap::Sm)
        .w_full()
        .child(Container::new().size(ContainerSize::Narrow).child(card("Narrow")))
        .child(Container::new().child(card("Default")))
        .child(Container::new().size(ContainerSize::Wide).child(card("Wide")))
        .child(Container::new().size(ContainerSize::Full).child(card("Full")));

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("Sizes", sizes))
}
