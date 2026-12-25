use cofob_design_system::{CircularProgress, Gap, Inline, Size, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let sizes = Inline::new()
        .child(CircularProgress::new("cpu", "CPU", 25.).size(Size::Sm))
        .child(CircularProgress::new("memory", "Memory", 50.))
        .child(CircularProgress::new("disk", "Disk", 75.).size(Size::Lg));
    let hidden = Inline::new()
        .gap(Gap::Sm)
        .child(
            CircularProgress::new("upload", "Upload", 40.)
                .size(Size::Sm)
                .show_value(false),
        )
        .child(Text::new("Uploading 2 of 5 files"));

    page(window, cx)
        .child(example(
            "Basic",
            CircularProgress::new("storage", "Storage used", 64.),
        ))
        .child(example("Sizes", sizes))
        .child(example(
            "Custom value",
            CircularProgress::new("lessons", "Completed lessons", 3.)
                .max(8.)
                .format_value(|_, value, max| format!("{value} / {max}").into()),
        ))
        .child(example("Hidden value", hidden))
        .child(example(
            "Animated",
            CircularProgress::new("sync", "Synchronization", 30.).animated(true),
        ))
}
