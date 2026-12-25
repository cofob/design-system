use cofob_design_system::{
    Align, Card, Gap, Grid, Inline, Link, Size, Stat, StatTrend, TrendDirection, TrendTone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let trends = Grid::new("trends")
        .columns(3)
        .min_column_width(160.)
        .child(
            Stat::new("Build time", "42 s")
                .trend(StatTrend::new(TrendDirection::Down, "6 s").tone(TrendTone::Success))
                .description("vs last week"),
        )
        .child(
            Stat::new("Error rate", "1.8%")
                .trend(StatTrend::new(TrendDirection::Up, "0.4%").tone(TrendTone::Danger))
                .description("vs last week"),
        )
        .child(
            Stat::new("Open issues", "14")
                .trend(StatTrend::new(TrendDirection::Flat, "0").label("Unchanged"))
                .description("vs last week"),
        );
    let sizes = Inline::new()
        .gap(Gap::Lg)
        .align(Align::End)
        .child(Stat::new("Small", "128").size(Size::Sm))
        .child(Stat::new("Medium", "128"))
        .child(Stat::new("Large", "128").size(Size::Lg));
    let link = |id, label| Link::new(id, label).href("https://cofob.dev");
    let cards = Grid::new("cards")
        .columns(2)
        .min_column_width(192.)
        .child(Card::new().child(
            Stat::new("Notes", "312").description(link("notes", "All notes")),
        ))
        .child(Card::new().child(
            Stat::new("Drafts", "7").description(link("drafts", "All drafts")),
        ));

    page(window, cx)
        .child(example("Basic", Stat::new("Visitors", "12,480")))
        .child(example(
            "Unit and description",
            Stat::new("Storage", "4.2").unit("GB").description("of 10 GB"),
        ))
        .child(wide_example("Trends", trends))
        .child(example("Sizes", sizes))
        .child(wide_example("In cards", cards))
}
