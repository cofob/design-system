use cofob_design_system::{
    Align, Gap, Icon, IconButtonSize, Side, Stack, Text, ToggleGroup, ToggleGroupItem,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::{
    example::{column, example, page},
    icons::{BOLD, ITALIC, MOVE, ROTATE_CW, UNDERLINE},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tags = window.use_keyed_state("tags", cx, |_, _| {
        vec![SharedString::from("bug"), "docs".into()]
    });
    let shown = tags.read(cx).clone();
    let issues: Vec<&str> = [
        ("Login fails", "bug"),
        ("Dark theme", "feature"),
        ("Install guide", "docs"),
    ]
    .into_iter()
    .filter(|(_, tag)| shown.is_empty() || shown.iter().any(|shown| shown == tag))
    .map(|(title, _)| title)
    .collect();
    let item = |value: &'static str, label: &'static str, icon| {
        ToggleGroupItem::new(value, label).icon(Icon::new(icon))
    };
    let sizes = |id: &'static str, label: &'static str| {
        ToggleGroup::new(id, label)
            .items([("size", "Size"), ("date", "Date")])
            .default_value(["size"])
    };

    page(window, cx)
        .child(example(
            "Basic",
            ToggleGroup::new("period", "Period")
                .items([
                    ("day", "Today"),
                    ("week", "This week"),
                    ("month", "This month"),
                ])
                .default_value(["week"]),
        ))
        .child(example(
            "Icon toolbar",
            ToggleGroup::new("format", "Text format")
                .multiple(true)
                .icon_only(true)
                .items([
                    item("bold", "Bold", BOLD),
                    item("italic", "Italic", ITALIC),
                    item("underline", "Underline", UNDERLINE),
                ])
                .default_value(["bold"]),
        ))
        .child(example(
            "Tooltips and shortcuts",
            ToggleGroup::new("tool", "Tool")
                .icon_only(true)
                .tooltip(Side::Bottom)
                .items([
                    item("move", "Move", MOVE).shortcut("W"),
                    item("rotate", "Rotate", ROTATE_CW).shortcut("E"),
                ])
                .default_value(["move"]),
        ))
        .child(example(
            "Filter",
            column(0.).child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        ToggleGroup::new("tag-filter", "Tags")
                            .multiple(true)
                            .items([("bug", "Bugs"), ("feature", "Features"), ("docs", "Docs")])
                            .value(shown)
                            .on_value_change(move |value, _, cx| tags.write(cx, value.to_vec())),
                    )
                    .child(Text::new(issues.join(", "))),
            ),
        ))
        .child(example(
            "Sizes",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Start)
                .child(sizes("xs", "Extra small columns").size(IconButtonSize::Xs))
                .child(sizes("sm", "Small columns").size(IconButtonSize::Sm))
                .child(sizes("md", "Medium columns"))
                .child(sizes("lg", "Large columns").size(IconButtonSize::Lg)),
        ))
        .child(example(
            "Disabled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Start)
                .child(
                    ToggleGroup::new("channels", "Channels")
                        .items([
                            ToggleGroupItem::new("email", "Email"),
                            ToggleGroupItem::new("sms", "SMS").disabled(true),
                            ToggleGroupItem::new("push", "Push"),
                        ])
                        .default_value(["email"]),
                )
                .child(
                    ToggleGroup::new("locked", "Locked channels")
                        .items([("email", "Email"), ("push", "Push")])
                        .default_value(["email"])
                        .disabled(true),
                ),
        ))
}
