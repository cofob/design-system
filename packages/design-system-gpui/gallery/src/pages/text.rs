use cofob_design_system::{Gap, Inline, Size, Stack, Text, TextTone, length};
use gpui::{App, Div, ParentElement as _, Styled as _, Window};

use crate::example::{example, page, wide_example};

const SUMMARY: &str = "The new version starts faster, keeps the scroll position, and shows the date of each change. It also reads old configuration files, so you do not have to change them. Restart the server after the update.";

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let sizes = Stack::new()
        .gap(Gap::Sm)
        .child(Text::new("Small").size(Size::Sm))
        .child(Text::new("Medium").size(Size::Md))
        .child(Text::new("Large").size(Size::Lg));
    let tones = Stack::new()
        .gap(Gap::Sm)
        .child(Text::new("Default"))
        .child(Text::new("Muted").tone(TextTone::Muted))
        .child(Text::new("Subtle").tone(TextTone::Subtle));
    let lines = Stack::new()
        .max_w(length(384.))
        .child(Text::new(SUMMARY).lines(1))
        .child(Text::new(SUMMARY).lines(2))
        .child(Text::new(SUMMARY).lines(3));
    let row = Inline::new()
        .gap(Gap::Sm)
        .child(Text::new("Version 2.1"))
        .child(
            Text::new("20 July 2026")
                .size(Size::Sm)
                .tone(TextTone::Muted),
        );

    page(window, cx)
        .child(example("Basic", Text::new("The menu keeps keyboard focus.")))
        .child(wide_example("Sizes", sizes))
        .child(wide_example("Tones", tones))
        .child(example("Number of lines", lines))
        .child(example("In a row", row))
}
