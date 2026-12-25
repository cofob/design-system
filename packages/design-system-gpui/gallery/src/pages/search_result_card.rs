use cofob_design_system::{Container, ContainerSize, PostSummary, SearchField, SearchResultCard, Stack};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{page, text, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let search = text("search", "font", window, cx);
    let query = search.read(cx).value(cx);
    let posts = ["How I test backups", "How to subset a font"];
    let results = posts
        .into_iter()
        .filter(|title| title.to_lowercase().contains(&query.trim().to_lowercase()))
        .map(|title| {
            SearchResultCard::new(title, PostSummary::new(title)).query(query.clone())
        });
    page(window, cx)
        .child(wide_example(
            "Basic",
            SearchResultCard::new(
                "basic",
                PostSummary::new("How to set up WireGuard")
                    .description("Install the server, add a client, and check the connection."),
            )
            .query("server"),
        ))
        .child(wide_example(
            "Dates and tags",
            SearchResultCard::new(
                "details",
                PostSummary::new("CSS cascade layers")
                    .published("19 July 2026")
                    .reading_time("6 min read")
                    .tags(["css", "layout"]),
            )
            .query("css")
            .heading_level(3),
        ))
        .child(wide_example(
            "With a search field",
            Container::new().size(ContainerSize::Narrow).child(
                Stack::new()
                    .child(SearchField::new(&search).label("Search"))
                    .children(results),
            ),
        ))
}
