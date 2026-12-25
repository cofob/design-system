use cofob_design_system::{Breadcrumbs, LinkItem};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            Breadcrumbs::new(
                "path",
                [
                    LinkItem::new("Home"),
                    LinkItem::new("Guides"),
                    LinkItem::new("Keyboard navigation"),
                ],
            ),
        ))
        .child(example(
            "Label",
            Breadcrumbs::new("folders", [LinkItem::new("Files"), LinkItem::new("Photos")])
                .label("Folder path"),
        ))
}
