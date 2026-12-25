use cofob_design_system::{StatusBar, StatusIndicator, TextPart, Tone};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            StatusBar::new("document")
                .label("Document")
                .item("Page 3 of 12")
                .item("1,840 words"),
        ))
        .child(wide_example(
            "Items at the end",
            StatusBar::new("file")
                .label("File")
                .item(TextPart::element(
                    "Saved",
                    StatusIndicator::new("Saved").tone(Tone::Success),
                ))
                .item("Markdown")
                .item("UTF-8")
                .item("2 spaces")
                .end("Line 24"),
        ))
}
