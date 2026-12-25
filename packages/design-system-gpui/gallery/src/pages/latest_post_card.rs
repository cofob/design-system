use cofob_design_system::{LatestPostCard, PostSummary};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::lake,
    example::{page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            LatestPostCard::new(
                "basic",
                PostSummary::new("How to set up WireGuard")
                    .description("Install the server, add a client, and check the connection.")
                    .published("19 July 2026")
                    .reading_time("4 min read"),
            ),
        ))
        .child(wide_example(
            "With an image",
            LatestPostCard::new(
                "image",
                PostSummary::new("Photos from Lake Bled")
                    .description("Twelve photos from July.")
                    .image(lake(), "A lake between two hills"),
            ),
        ))
        .child(wide_example(
            "Eyebrow and heading level",
            LatestPostCard::new("eyebrow", PostSummary::new("Backup tool 2.0"))
                .eyebrow("New project")
                .heading_level(3),
        ))
}
