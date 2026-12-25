use cofob_design_system::{
    Button, ButtonVariant, Gap, Panel, Splitter, SplitterPane, SplitterSize, SplitterValue, Stack,
    Text,
};
use gpui::{App, Div, IntoElement, ParentElement as _, Styled as _, Window, div, rems};

use crate::example::{page, wide_example};

fn area(height: f32, splitter: Splitter) -> Div {
    div().h(rems(height)).child(splitter)
}

/// An area with a text in it.
fn pane(id: &'static str, text: &'static str) -> SplitterPane {
    SplitterPane::new(id, Panel::new(id).child(text)).label(text)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let stored: SplitterValue = [("outline".into(), SplitterSize::Pixels(140.))].into();
    let saved = window.use_keyed_state("saved", cx, |_, _| stored.clone());
    let saved_text = format!("Saved: {:?}", saved.read(cx));
    let sizes = window.use_keyed_state("sizes", cx, |_, _| SplitterValue::new());
    let current = sizes.read(cx).clone();
    let reset = sizes.clone();

    page(window, cx)
        .child(wide_example(
            "Basic",
            area(
                10.,
                Splitter::new("basic")
                    .pane(pane("notes", "Notes").size(200.))
                    .pane(pane("text", "Text of the note")),
            ),
        ))
        .child(wide_example(
            "Below each other",
            area(
                14.,
                Splitter::new("vertical")
                    .vertical()
                    .pane(pane("query", "Query").size(SplitterSize::Percent(50.)))
                    .pane(pane("result", "Result")),
            ),
        ))
        .child(wide_example(
            "Smallest and largest sizes",
            area(
                10.,
                Splitter::new("limits")
                    .pane(pane("folders", "Folders").size(160.).min(100.).max(240.))
                    .pane(pane("messages", "Messages").min(120.))
                    .pane(
                        pane("message", "Message")
                            .size(SplitterSize::Percent(40.))
                            .min(SplitterSize::Percent(20.))
                            .max(SplitterSize::Percent(60.)),
                    ),
            ),
        ))
        .child(wide_example(
            "Saved sizes",
            Stack::new()
                .child(area(
                    10.,
                    Splitter::new("saved")
                        .default_value(stored)
                        .on_value_commit(move |value, _, cx| saved.write(cx, value.clone()))
                        .pane(pane("outline", "Outline").size(200.))
                        .pane(pane("page", "Page")),
                ))
                .child(Text::new(saved_text)),
        ))
        .child(wide_example(
            "Controlled",
            Stack::new()
                .child(area(
                    10.,
                    Splitter::new("controlled")
                        .value(current)
                        .on_value_change(move |value, _, cx| sizes.write(cx, value.clone()))
                        .pane(pane("chats", "Chats").size(160.))
                        .pane(pane("chat", "Chat"))
                        .pane(pane("profile", "Profile").size(160.)),
                ))
                .child(
                    div().flex().child(
                        Button::new("reset", "Reset sizes")
                            .variant(ButtonVariant::Secondary)
                            .on_click(move |_, _, cx| reset.write(cx, SplitterValue::new())),
                    ),
                )
                .gap(Gap::Md),
        ))
        .child(wide_example("Nested", area(18., nested())))
}

fn nested() -> Splitter {
    let titled = |id, title, text: &'static str| {
        Panel::new(id).title(title).child(text).into_any_element()
    };
    let tools = Splitter::new("tool-panels")
        .vertical()
        .pane(
            SplitterPane::new("layers", titled("layers", "Layers", "Background, Logo"))
                .label("Layers")
                .size(SplitterSize::Percent(50.)),
        )
        .pane(SplitterPane::new(
            "colors",
            titled("colors", "Colors", "Blue, Gray"),
        ));
    Splitter::new("nested")
        .pane(pane("drawing", "Drawing"))
        .pane(SplitterPane::new("tools", tools).label("Tools").size(200.))
}
