use std::rc::Rc;

use cofob_design_system::{
    ButtonVariant, Drawer, EmptyState, Icon, IconButton, IconButtonSize, Inline, Justify, Panel,
    Side, Splitter, SplitterPane, SplitterSize,
};
use gpui::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _, Window,
    div, rems,
};

use super::is_wide;
use crate::icons;

/// A list, and the details of the selected item. In a wide window they are next to each other.
#[derive(IntoElement)]
pub struct MasterDetail {
    list: AnyElement,
    details: Option<AnyElement>,
    empty_title: &'static str,
    rows: bool,
}

impl MasterDetail {
    /// The empty title shows in a wide window if no item is selected.
    pub fn new(list: impl IntoElement, empty_title: &'static str) -> Self {
        Self {
            list: list.into_any_element(),
            details: None,
            empty_title,
            rows: false,
        }
    }

    /// A view with a [`SidePanel`].
    pub fn details(mut self, details: Option<impl IntoElement>) -> Self {
        self.details = details.map(IntoElement::into_any_element);
        self
    }

    /// Long rows are hard to read, so the details get the additional width.
    pub fn rows(mut self, rows: bool) -> Self {
        self.rows = rows;
        self
    }
}

impl RenderOnce for MasterDetail {
    fn render(self, window: &mut Window, _: &mut App) -> impl IntoElement {
        if !is_wide(window) {
            // The details are a drawer.
            return div()
                .size_full()
                .child(self.list)
                .children(self.details)
                .into_any_element();
        }
        let details = self.details.unwrap_or_else(|| {
            Panel::new("details")
                .label("Details")
                .child(EmptyState::new(self.empty_title))
                .into_any_element()
        });
        let list = SplitterPane::new("list", self.list).label("Width of the list");
        let details = SplitterPane::new("details", details)
            .label("Width of the details")
            .min(384.);
        let (id, list, details) = if self.rows {
            ("rows", list.size(960.).min(480.), details)
        } else {
            let size = SplitterSize::Percent(26.);
            let details = details.size(size).max(SplitterSize::Percent(50.));
            ("cards", list, details)
        };
        Splitter::new(id)
            .pane(list)
            .pane(details)
            .into_any_element()
    }
}

type CloseHandler = Rc<dyn Fn(&mut Window, &mut App)>;

/// The details of an item: a panel next to the list in a wide window, or else a drawer.
#[derive(IntoElement)]
pub struct SidePanel {
    title: SharedString,
    on_close: CloseHandler,
    footer: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

impl SidePanel {
    pub fn new(
        title: impl Into<SharedString>,
        on_close: impl Fn(&mut Window, &mut App) + 'static,
    ) -> Self {
        Self {
            title: title.into(),
            on_close: Rc::new(on_close),
            footer: Vec::new(),
            children: Vec::new(),
        }
    }

    pub fn footer(mut self, button: impl IntoElement) -> Self {
        self.footer.push(button.into_any_element());
        self
    }
}

impl ParentElement for SidePanel {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for SidePanel {
    fn render(self, window: &mut Window, _: &mut App) -> impl IntoElement {
        let on_close = self.on_close;
        // Fields are not wider than this in a wide panel.
        let width = rems(42.);
        if is_wide(window) {
            let close = IconButton::new("close", "Close")
                .icon(Icon::new(icons::X))
                .size(IconButtonSize::Sm)
                .variant(ButtonVariant::Ghost)
                .on_click(move |_, window, cx| on_close(window, cx));
            let footer = Inline::new()
                .max_w(width)
                .justify(Justify::Between)
                .children(self.footer);
            return Panel::new("details")
                .title(self.title)
                .action(close)
                .footer(footer)
                .child(div().max_w(width).children(self.children))
                .into_any_element();
        }
        let drawer = Drawer::new("details", self.title)
            .side(Side::Right)
            .open(true)
            .on_open_change(move |open, window, cx| {
                if !open {
                    on_close(window, cx);
                }
            })
            .children(self.children);
        self.footer
            .into_iter()
            .fold(drawer, Drawer::footer)
            .into_any_element()
    }
}
