use cofob_design_system::{
    AppShell, ColorMode, Density, Heading, Inline, LinkItem, Navbar, SegmentedControl, Sidebar,
    SidebarGroup, Size, Theme, length,
};
use gpui::{
    AnyView, Context, IntoElement, ParentElement as _, Render, ScrollHandle, Styled as _, Window,
    div,
};

use crate::pages::PAGES;

const COLOR_MODES: [(&str, &str, ColorMode); 3] = [
    ("light", "Light", ColorMode::Light),
    ("dark", "Dark", ColorMode::Dark),
    ("system", "System", ColorMode::System),
];
const DENSITIES: [(&str, &str, Density); 3] = [
    ("comfortable", "Comfortable", Density::Comfortable),
    ("compact", "Compact", Density::Compact),
    ("dense", "Dense", Density::Dense),
];

/// The list of pages, the theme switches, and one page.
pub struct Gallery {
    selected: usize,
    page: AnyView,
    scroll: ScrollHandle,
}

impl Gallery {
    pub fn new(selected: usize, window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            selected,
            page: (PAGES[selected].open)(window, cx),
            scroll: ScrollHandle::new(),
        }
    }

    fn select(&mut self, selected: usize, window: &mut Window, cx: &mut Context<Self>) {
        self.selected = selected;
        self.page = (PAGES[selected].open)(window, cx);
        self.scroll = ScrollHandle::new();
        cx.notify();
    }

    fn sidebar(&self, cx: &mut Context<Self>) -> Sidebar {
        let pages: Vec<_> = PAGES.iter().enumerate().collect();
        Sidebar::new("pages")
            .label("Components")
            .trigger_label("Components")
            .groups(
                pages
                    .chunk_by(|(_, one), (_, other)| one.category == other.category)
                    .map(|pages| {
                        let links = pages.iter().map(|&(index, page)| {
                            LinkItem::new(page.title)
                                .current(index == self.selected)
                                .on_click(cx.listener(move |gallery, _, window, cx| {
                                    gallery.select(index, window, cx);
                                }))
                        });
                        SidebarGroup::new(links.collect::<Vec<_>>())
                            .label(pages[0].1.category)
                            .collapsible(true)
                    }),
            )
    }
}

/// The value of `current` and a function that finds the choice with a value.
fn position<T: Copy + PartialEq>(
    choices: &'static [(&'static str, &'static str, T)],
    current: T,
) -> (&'static str, impl Fn(&str) -> T) {
    let value = choices
        .iter()
        .find(|choice| choice.2 == current)
        .map_or("", |choice| choice.0);
    let find = move |value: &str| {
        choices
            .iter()
            .find(|choice| choice.0 == value)
            .map_or(current, |choice| choice.2)
    };
    (value, find)
}

impl Render for Gallery {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let (color_mode, find_color_mode) = position(&COLOR_MODES, Theme::color_mode(cx));
        let (density, find_density) = position(&DENSITIES, Theme::density(cx));
        let switches = Inline::new()
            .wrap(false)
            .child(
                SegmentedControl::new("color-mode", "Theme")
                    .label_hidden(true)
                    .size(Size::Sm)
                    .options(COLOR_MODES.map(|(id, label, _)| (id, label)))
                    .value(color_mode)
                    .on_value_change(move |value, _, cx| {
                        Theme::set_color_mode(find_color_mode(value), cx);
                    }),
            )
            .child(
                SegmentedControl::new("density", "Density")
                    .label_hidden(true)
                    .size(Size::Sm)
                    .options(DENSITIES.map(|(id, label, _)| (id, label)))
                    .value(density)
                    .on_value_change(move |value, _, cx| {
                        Theme::set_density(find_density(value), cx);
                    }),
            );
        let title = PAGES[self.selected].title;

        AppShell::new("gallery")
            .full_height(true)
            .track_scroll(&self.scroll)
            .header(
                Navbar::new("header", "cofob design system")
                    .sticky(true)
                    .actions(switches),
            )
            .sidebar(self.sidebar(cx))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(length(metrics.space_6))
                    .p(length(metrics.space_6))
                    .child(Heading::new(title).level(1))
                    .child(self.page.clone()),
            )
    }
}
