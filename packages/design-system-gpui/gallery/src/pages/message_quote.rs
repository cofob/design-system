use cofob_design_system::{Gap, MessageQuote, Stack, Text};
use gpui::{App, Div, ParentElement as _, SharedString, Styled as _, Window, img};

use crate::{
    drawings::heart,
    example::{example, page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let status = window.use_keyed_state("status", cx, |_, _| SharedString::default());
    let shown = status.read(cx).clone();
    let set = |text: &'static str| {
        let status = status.clone();
        move |_: &mut Window, cx: &mut App| {
            status.update(cx, |status, cx| {
                *status = text.into();
                cx.notify();
            });
        }
    };
    page(window, cx)
        .child(example(
            "Basic",
            MessageQuote::new("basic", "Ada", "Can you bring the map?"),
        ))
        .child(example(
            "Link",
            MessageQuote::new(
                "link",
                "Pinned message",
                "The meeting point is the north gate.",
            )
            .href("https://design.cofob.dev/components/message-quote/"),
        ))
        .child(wide_example(
            "Buttons",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    MessageQuote::new("buttons", "Ada", "Photo")
                        .leading(img(heart()).size_full())
                        .on_select(set("Opened"))
                        .on_remove(set("Removed"))
                        .remove_label("Cancel the answer"),
                )
                .children((!shown.is_empty()).then(|| Text::new(shown))),
        ))
}
