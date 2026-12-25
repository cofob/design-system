use std::time::Duration;

use cofob_design_system::{
    Button, ButtonVariant, Gap, Icon, IconButton, Inline, Link, Side, Tooltip,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{example, page},
    icons::ARCHIVE,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            Tooltip::new(
                "archive",
                "Archived notes stay searchable",
                IconButton::new("archive-note", "Archive note").icon(Icon::new(ARCHIVE)),
            ),
        ))
        .child(example(
            "Placement",
            Inline::new().gap(Gap::Sm).children(
                [
                    ("Top", "Above the button", Side::Top),
                    ("Right", "After the button", Side::Right),
                    ("Bottom", "Below the button", Side::Bottom),
                    ("Left", "Before the button", Side::Left),
                ]
                .map(|(label, content, side)| {
                    let button = Button::new(label, label).variant(ButtonVariant::Secondary);
                    Tooltip::new(content, content, button).placement(side)
                }),
            ),
        ))
        .child(example(
            "Delay",
            Inline::new()
                .child(
                    Tooltip::new("status", "Opens at once", Link::new("open-status", "Status"))
                        .delay(Duration::ZERO),
                )
                .child(
                    Tooltip::new(
                        "changelog",
                        "Opens after 2 seconds",
                        Link::new("open-changelog", "Changelog"),
                    )
                    .delay(Duration::from_secs(2)),
                ),
        ))
}
