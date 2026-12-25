use cofob_design_system::{Choice, Gap, Select, Size, Stack, Text};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let order = window.use_keyed_state("order", cx, |_, _| SharedString::from("newest"));
    let current = order.read(cx).clone();
    let form = || column(0.);
    let rows = |id: &'static str, label: &'static str| {
        Select::new(id).label(label).options([("10", "10 rows")])
    };

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Select::new("region")
                    .label("Region")
                    .options([
                        ("eu", "Europe"),
                        ("us", "North America"),
                        ("ap", "Asia Pacific"),
                    ])
                    .default_value("eu"),
            ),
        ))
        .child(example(
            "Placeholder and hint",
            form().child(
                Select::new("role")
                    .label("Role")
                    .placeholder("Choose a role")
                    .hint("You can change it later.")
                    .options([("editor", "Editor"), ("viewer", "Viewer")])
                    .required(true),
            ),
        ))
        .child(example(
            "Groups",
            form().child(Select::new("font").label("Font").options([
                Choice::new("manrope", "Manrope").group("Sans serif"),
                Choice::new("inter", "Inter").group("Sans serif"),
                Choice::new("plex-mono", "IBM Plex Mono").group("Monospace"),
            ])),
        ))
        .child(example(
            "With an error",
            form().child(
                Select::new("plan")
                    .label("Plan")
                    .options([("free", "Free"), ("team", "Team")])
                    .error(Some("This plan does not include private notes.")),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(rows("small", "Small").size(Size::Sm))
                    .child(rows("medium", "Medium").size(Size::Md))
                    .child(rows("large", "Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        Select::new("sort-order")
                            .label("Order")
                            .options([("newest", "Newest first"), ("oldest", "Oldest first")])
                            .value(current.clone())
                            .on_value_change(move |value, _, cx| order.write(cx, value.clone())),
                    )
                    .child(Text::new(format!("Order: {current}"))),
            ),
        ))
}
