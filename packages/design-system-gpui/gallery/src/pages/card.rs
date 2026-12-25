use cofob_design_system::{
    Button, Card, CardPadding, CardVariant, Grid, Heading, HeadingSize, Size, Text,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let title = |title: &'static str| {
        Heading::new(title)
            .id(title)
            .level(3)
            .size(HeadingSize::Sm)
    };
    let variants = Grid::new("variants")
        .columns(3)
        .min_column_width(160.)
        .child(Card::new().child(Text::new("Default")))
        .child(
            Card::new()
                .variant(CardVariant::Elevated)
                .child(Text::new("Elevated")),
        )
        .child(
            Card::new()
                .variant(CardVariant::Outlined)
                .child(Text::new("Outlined")),
        );
    let paddings = Grid::new("paddings")
        .columns(4)
        .min_column_width(128.)
        .child(
            Card::new()
                .padding(CardPadding::None)
                .child(Text::new("None")),
        )
        .child(
            Card::new()
                .padding(CardPadding::Sm)
                .child(Text::new("Small")),
        )
        .child(Card::new().child(Text::new("Medium")))
        .child(
            Card::new()
                .padding(CardPadding::Lg)
                .child(Text::new("Large")),
        );
    let link = Card::new()
        .href("Reports", "https://cofob.dev")
        .child(title("Reports"))
        .child(Text::new("Open the weekly summary."));
    let sections = Card::new()
        .header(title("Storage"))
        .child(Text::new("4.2 GB of 10 GB used."))
        .footer(Button::new("upgrade", "Upgrade").size(Size::Sm));
    let article = Card::new()
        .article("Release notes")
        .child(title("Release notes"))
        .child(Text::new("Version 2.0 adds a table component."));

    page(window, cx)
        .child(example(
            "Basic",
            column(0.).child(Card::new().child(Text::new("4.2 GB of 10 GB used."))),
        ))
        .child(wide_example("Variants", variants))
        .child(wide_example("Padding", paddings))
        .child(example("Link", column(0.).child(link)))
        .child(example("Header and footer", column(0.).child(sections)))
        .child(example("Article", column(0.).child(article)))
}
