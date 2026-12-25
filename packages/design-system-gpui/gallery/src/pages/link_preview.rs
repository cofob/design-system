use cofob_design_system::LinkPreview;
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::map,
    example::{example, page},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            LinkPreview::new("basic", "Ten short walks")
                .href("https://design.cofob.dev/components/link-preview/")
                .description("Routes of one to two hours that start at a station.")
                .site("walks.example"),
        ))
        .child(example(
            "Picture",
            LinkPreview::new("picture", "North gate")
                .href("https://example.com/")
                .site("Map")
                .image(map())
                .external(true),
        ))
}
