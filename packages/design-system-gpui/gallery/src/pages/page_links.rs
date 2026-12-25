use cofob_design_system::{PageLink, PageLinks};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            PageLinks::new("docs")
                .previous(PageLink::new("Installation"))
                .next(PageLink::new("Backups")),
        ))
        .child(wide_example(
            "Labels",
            PageLinks::new("posts")
                .label("More posts")
                .previous(PageLink::new("A quiet fan for the server").label("Newer post"))
                .next(PageLink::new("How I replaced a broken disk").label("Older post")),
        ))
        .child(wide_example(
            "First page",
            PageLinks::new("first")
                .label("Documentation pages")
                .next(PageLink::new("Installation")),
        ))
}
