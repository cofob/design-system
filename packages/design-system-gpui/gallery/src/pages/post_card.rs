use cofob_design_system::{Container, ContainerSize, Heading, PostCard, PostSummary, Stack};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::lake,
    example::{page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let posts = [
        ("How I test backups", "2 July 2026"),
        ("How to subset a font", "8 June 2026"),
    ];
    let cards = posts.map(|(title, date)| {
        PostCard::new(title, PostSummary::new(title).published(date)).heading_level(3)
    });
    page(window, cx)
        .child(wide_example(
            "Basic",
            PostCard::new(
                "basic",
                PostSummary::new("How to set up WireGuard")
                    .description("Install the server, add a client, and check the connection."),
            )
            .heading_level(3),
        ))
        .child(wide_example(
            "Image, dates and tags",
            PostCard::new(
                "details",
                PostSummary::new("Photos from Lake Bled")
                    .published("19 July 2026")
                    .updated("21 July 2026")
                    .reading_time("4 min read")
                    .tags(["travel", "photos"])
                    .image(lake(), ""),
            )
            .heading_level(3),
        ))
        .child(wide_example(
            "In a list",
            Container::new().size(ContainerSize::Narrow).child(
                Stack::new()
                    .child(Heading::new("Recent posts").level(2))
                    .children(cards),
            ),
        ))
}
