use gpui::{
    AnyElement, App, Div, ElementId, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, ScrollHandle, Stateful, StatefulInteractiveElement as _, Styled as _, Window,
    div,
};

use crate::{
    ScrollArea,
    scope::scoped,
    theme::{ROOT_FONT_SIZE, Theme, color},
};

/// The width of the [`crate::Container`]s in an [`AppShell`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum AppShellWidth {
    #[default]
    Default,
    Wide,
    Full,
}

/// The header, the sidebar, the content, and the footer of a window. It fills its parent.
#[derive(IntoElement)]
pub struct AppShell {
    id: ElementId,
    header: Option<AnyElement>,
    sidebar: Option<AnyElement>,
    footer: Option<AnyElement>,
    width: AppShellWidth,
    full_height: bool,
    scroll: Option<ScrollHandle>,
    children: Vec<AnyElement>,
}

impl AppShell {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            header: None,
            sidebar: None,
            footer: None,
            width: AppShellWidth::default(),
            full_height: false,
            scroll: None,
            children: Vec::new(),
        }
    }

    pub fn header(mut self, header: impl IntoElement) -> Self {
        self.header = Some(header.into_any_element());
        self
    }

    /// Next to the content, or above it in a narrow window.
    pub fn sidebar(mut self, sidebar: impl IntoElement) -> Self {
        self.sidebar = Some(sidebar.into_any_element());
        self
    }

    pub fn footer(mut self, footer: impl IntoElement) -> Self {
        self.footer = Some(footer.into_any_element());
        self
    }

    pub fn width(mut self, width: AppShellWidth) -> Self {
        self.width = width;
        self
    }

    /// Only the content scrolls. Otherwise the whole page scrolls.
    pub fn full_height(mut self, full_height: bool) -> Self {
        self.full_height = full_height;
        self
    }

    /// Reads and sets the scroll position from outside.
    pub fn track_scroll(mut self, scroll: &ScrollHandle) -> Self {
        self.scroll = Some(scroll.clone());
        self
    }
}

impl ParentElement for AppShell {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

fn landmark(id: &'static str, role: Role, content: AnyElement) -> Stateful<Div> {
    div().id(id).flex_none().role(role).child(content)
}

impl RenderOnce for AppShell {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let wide = window.viewport_size().width / window.rem_size() * ROOT_FONT_SIZE >= 768.;
        let scroll_area = |id: &'static str| match &self.scroll {
            Some(scroll) => ScrollArea::new(id).track_scroll(scroll),
            None => ScrollArea::new(id),
        };
        let main = div().id("main").role(Role::Main).min_w_0();
        let main = if self.full_height {
            main.flex_1()
                .min_h_0()
                .child(scroll_area("content").children(self.children))
        } else {
            main.flex_grow(1.).flex_shrink_0().children(self.children)
        };
        let footer = self
            .footer
            .map(|footer| landmark("footer", Role::ContentInfo, footer));
        let (header, sidebar) = match (self.header, self.sidebar) {
            (Some(header), Some(sidebar)) => {
                let header = landmark(
                    "header",
                    Role::Banner,
                    scoped(header, |values| values.beside_sidebar = true).into_any_element(),
                );
                if wide {
                    (Some(header.into_any_element()), Some(sidebar))
                } else {
                    // Both share a row, and the sidebar is only a button.
                    let sidebar = scoped(sidebar, |values| values.beside_header = true);
                    let row = div()
                        .flex()
                        .flex_none()
                        .items_center()
                        .border_b_1()
                        .border_color(color(Theme::current(window, cx).palette.border))
                        .child(landmark(
                            "sidebar",
                            Role::Complementary,
                            sidebar.into_any_element(),
                        ))
                        .child(header.flex_1().min_w_0());
                    (Some(row.into_any_element()), None)
                }
            }
            (header, sidebar) => (
                header.map(|header| landmark("header", Role::Banner, header).into_any_element()),
                sidebar,
            ),
        };
        let body = match sidebar {
            Some(sidebar) if wide => div()
                .flex()
                .flex_grow(1.)
                .min_h_0()
                .child(landmark("sidebar", Role::Complementary, sidebar))
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .flex_1()
                        .min_w_0()
                        .child(main)
                        .children(footer),
                ),
            sidebar => div()
                .flex()
                .flex_col()
                .flex_grow(1.)
                .min_h_0()
                .children(sidebar.map(|sidebar| landmark("sidebar", Role::Complementary, sidebar)))
                .child(main)
                .children(footer),
        };
        let page = div().flex().flex_col().children(header).child(body);
        let shell = if self.full_height {
            div().id(self.id).size_full().child(page.size_full())
        } else {
            div()
                .id(self.id)
                .size_full()
                .child(scroll_area("page").child(page.min_h_full()))
        };
        let width = self.width;
        scoped(shell, move |values| values.shell_width = width)
    }
}
