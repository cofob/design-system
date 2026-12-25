use cofob_design_system::{BlueLine, Heading};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            Heading::new("Notes on ").child(BlueLine::new("web design")),
        ))
        .child(example(
            "Animated",
            Heading::new(BlueLine::new("Projects").animate(true)),
        ))
        .child(example(
            "Rainbow",
            Heading::new(BlueLine::new("Colors").rainbow(true)),
        ))
}
