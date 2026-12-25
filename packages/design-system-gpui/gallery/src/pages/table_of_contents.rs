use cofob_design_system::{
    ContentsItem, ContentsTracker, Gap, Grid, Prose, ScrollArea, Stack, TableOfContents, Text,
};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, SharedString,
    Styled as _, Window, div, rems,
};

use crate::example::{page, wide_example};

struct ContentsPage {
    terms: ContentsTracker,
    section: Option<SharedString>,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| ContentsPage {
        terms: ContentsTracker::new(),
        section: None,
    })
    .into()
}

fn columns(id: &'static str, contents: impl IntoElement, text: impl IntoElement) -> Grid {
    Grid::new(id).columns(2).child(contents).child(text)
}

impl Render for ContentsPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let item = ContentsItem::new;
        let basic = columns(
            "basic-columns",
            TableOfContents::new(
                "basic",
                [item("install", "Install"), item("configure", "Configure")],
            ),
            Prose::new("basic-text")
                .section("install", 3, "Install")
                .paragraph("Add the package.")
                .section("configure", 3, "Configure")
                .paragraph("Set the theme."),
        );
        let theme = item("theme", "Theme")
            .child(item("colors", "Colors"))
            .child(item("dark-mode", "Dark mode"));
        let nested = columns(
            "nested-columns",
            TableOfContents::new("nested", [theme, item("release", "Release")]).label("Contents"),
            Prose::new("nested-text")
                .section("theme", 3, "Theme")
                .section("colors", 4, "Colors")
                .paragraph("Use the color tokens.")
                .section("dark-mode", 4, "Dark mode")
                .paragraph("It follows the system.")
                .section("release", 3, "Release")
                .paragraph("Build and publish."),
        );
        let initial = columns(
            "initial-columns",
            TableOfContents::new(
                "initial",
                [item("summary", "Summary"), item("results", "Results")],
            )
            .label("Report")
            .default_active_id("summary"),
            Prose::new("initial-text")
                .section("summary", 3, "Summary")
                .paragraph("Pages load faster.")
                .section("results", 3, "Results")
                .paragraph("The median is 0.8 s."),
        );
        let section = self.section.clone();
        let contents = TableOfContents::new(
            "terms",
            [
                item("delivery", "Delivery"),
                item("returns", "Returns"),
                item("warranty", "Warranty"),
            ],
        )
        .label("Terms")
        .tracker(&self.terms)
        .active_id(section.clone())
        .on_active_change(cx.listener(|page, section: &Option<SharedString>, _, cx| {
            page.section = section.clone();
            cx.notify();
        }));
        let scrolled = columns(
            "terms-columns",
            Stack::new().gap(Gap::Sm).child(contents).child(Text::new(format!(
                "Section: {}",
                section.as_deref().unwrap_or("none")
            ))),
            div().h(rems(12.)).child(
                ScrollArea::new("terms-text")
                    .track_scroll(self.terms.scroll())
                    .child(
                        Prose::new("terms-prose")
                            .tracker(&self.terms)
                            .section("delivery", 3, "Delivery")
                            .paragraph("Orders leave the next day.")
                            .section("returns", 3, "Returns")
                            .paragraph("You have 30 days.")
                            .section("warranty", 3, "Warranty")
                            .paragraph("It lasts two years."),
                    ),
            ),
        );

        page(window, cx)
            .child(wide_example("Basic", basic))
            .child(wide_example("Subsections and title", nested))
            .child(wide_example("Initial section", initial))
            .child(wide_example("Controlled, in a scroll area", scrolled))
    }
}
