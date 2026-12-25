use cofob_design_system::{Align, Gap, Pagination, PaginationItem, Stack, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let current = window.use_keyed_state("page", cx, |_, _| 1);
    let shown = *current.read(cx);

    page(window, cx)
        .child(example(
            "Basic",
            Pagination::new("blog", 2, 3).label("Blog pages"),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(format!("Page {shown} of 3")))
                .child(
                    Pagination::new("results", shown, 3)
                        .label("Search results")
                        .on_page_change(move |page, _, cx| current.write(cx, page)),
                ),
        ))
        .child(example(
            "Many pages",
            Pagination::new("archive", 10, 20)
                .label("Archive pages")
                .sibling_count(2),
        ))
        .child(example(
            "Page labels",
            Pagination::new("years", 1, 3).label("Years").items([
                PaginationItem::new(1, "2026"),
                PaginationItem::new(2, "2025"),
                PaginationItem::new(3, "2024"),
            ]),
        ))
        .child(example(
            "Translation",
            Pagination::new("german", 2, 3)
                .label("Seiten")
                .previous_label("Zurück")
                .next_label("Weiter")
                .page_label("Seite"),
        ))
}
