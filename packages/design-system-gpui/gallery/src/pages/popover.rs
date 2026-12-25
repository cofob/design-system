use cofob_design_system::{
    Align, Button, ButtonVariant, Gap, Icon, IconButton, Inline, Link, Popover, Side, Stack, Text,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{example, page},
    icons::INFO,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let close = open.clone();
    let is_open = *open.read(cx);

    page(window, cx)
        .child(example(
            "Basic",
            Popover::new("storage", "Storage details").child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(Text::new("4.2 GB of 10 GB used."))
                    .child(Link::new("manage", "Manage storage")),
            ),
        ))
        .child(example(
            "Placement",
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Popover::new("top", "Top")
                        .placement(Side::Top)
                        .child("Above the button"),
                )
                .child(
                    Popover::new("right", "Right")
                        .placement(Side::Right)
                        .child("After the button"),
                )
                .child(Popover::new("bottom", "Bottom").child("Below the button"))
                .child(
                    Popover::new("left", "Left")
                        .placement(Side::Left)
                        .child("Before the button"),
                ),
        ))
        .child(example(
            "Custom trigger",
            Popover::new("drafts", IconButton::new("about", "About drafts").icon(Icon::new(INFO)))
                .child("Only you can see drafts."),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(if is_open { "Open" } else { "Closed" }))
                .child(
                    Popover::new("share", "Share")
                        .open(is_open)
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .child(
                            Button::new("copy", "Copy link")
                                .on_click(move |_, _, cx| close.write(cx, false)),
                        ),
                ),
        ))
        .child(example(
            "Trigger label",
            Popover::new(
                "warnings",
                Button::new("show", "2")
                    .variant(ButtonVariant::Secondary)
                    .accessibility_label("Show 2 warnings"),
            )
            .child("Two links do not work."),
        ))
}
