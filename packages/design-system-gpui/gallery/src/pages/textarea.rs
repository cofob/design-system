use cofob_design_system::{Gap, Size, Stack, Text, Textarea, TextareaState};
use gpui::{App, Div, Entity, ParentElement as _, Window};

use crate::example::{column, example, page};

fn text(
    id: &'static str,
    value: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TextareaState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TextareaState::new(window, cx).default_value(value, window, cx)
    })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let comment = text("comment", "", window, cx);
    let notes = text("notes", "Fixes keyboard focus in the menu.", window, cx);
    let reason = text("reason", "", window, cx);
    let small = text("small", "", window, cx);
    let medium = text("medium", "", window, cx);
    let large = text("large", "", window, cx);
    let summary = window.use_keyed_state("summary", cx, |window, cx| {
        TextareaState::new(window, cx).max_length(160, cx)
    });
    let message = text("message", "", window, cx);
    let recipients = text("recipients", "mira@example.com", window, cx);
    let count = recipients.read(cx).value(cx).lines().count();

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(Textarea::new(&comment).label("Comment")),
        ))
        .child(example(
            "Hint and default value",
            form().child(
                Textarea::new(&notes)
                    .label("Release notes")
                    .rows(6)
                    .hint("Markdown is supported."),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                Textarea::new(&reason)
                    .label("Reason")
                    .error(Some("Describe the problem.")),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(Textarea::new(&small).label("Small").size(Size::Sm).rows(2))
                    .child(Textarea::new(&medium).label("Medium").rows(2))
                    .child(Textarea::new(&large).label("Large").size(Size::Lg).rows(2)),
            ),
        ))
        .child(example(
            "Character counter",
            form().child(
                Textarea::new(&summary)
                    .label("Summary")
                    .show_count(true)
                    .count_label("Summary characters"),
            ),
        ))
        .child(example(
            "Grows with the text",
            form().child(
                Textarea::new(&message)
                    .label("Message")
                    .autosize(true)
                    .rows(2)
                    .max_rows(6),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        Textarea::new(&recipients)
                            .label("Recipients")
                            .hint("One address on each line."),
                    )
                    .child(Text::new(format!("Recipients: {count}"))),
            ),
        ))
}
