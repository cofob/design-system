use std::rc::Rc;

use gpui::FontWeight;
use gpui::{
    App, CursorStyle, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window,
    accesskit::AriaCurrent, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A page with its own label in a [`Pagination`].
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PaginationItem {
    page: usize,
    label: Option<SharedString>,
}

impl PaginationItem {
    pub fn new(page: usize, label: impl Into<SharedString>) -> Self {
        Self {
            page,
            label: Some(label.into()),
        }
    }
}

type PageHandler = Rc<dyn Fn(usize, &mut Window, &mut App)>;

/// Buttons for the pages of a list. The first page is 1.
#[derive(IntoElement)]
pub struct Pagination {
    id: ElementId,
    label: SharedString,
    page: usize,
    total_pages: usize,
    items: Vec<PaginationItem>,
    sibling_count: usize,
    previous_label: SharedString,
    next_label: SharedString,
    page_label: SharedString,
    on_page_change: Option<PageHandler>,
}

impl Pagination {
    pub fn new(id: impl Into<ElementId>, page: usize, total_pages: usize) -> Self {
        Self {
            id: id.into(),
            label: "Pagination".into(),
            page,
            total_pages,
            items: Vec::new(),
            sibling_count: 1,
            previous_label: "Previous".into(),
            next_label: "Next".into(),
            page_label: "Page".into(),
            on_page_change: None,
        }
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Pages with their own labels.
    pub fn items(mut self, items: impl IntoIterator<Item = PaginationItem>) -> Self {
        self.items = items.into_iter().collect();
        self
    }

    /// How many pages are visible on each side of the current page.
    pub fn sibling_count(mut self, count: usize) -> Self {
        self.sibling_count = count;
        self
    }

    pub fn previous_label(mut self, label: impl Into<SharedString>) -> Self {
        self.previous_label = label.into();
        self
    }

    pub fn next_label(mut self, label: impl Into<SharedString>) -> Self {
        self.next_label = label.into();
        self
    }

    /// Screen readers read this word before the number of a page.
    pub fn page_label(mut self, label: impl Into<SharedString>) -> Self {
        self.page_label = label.into();
        self
    }

    pub fn on_page_change(
        mut self,
        handler: impl Fn(usize, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_page_change = Some(Rc::new(handler));
        self
    }
}

/// The first page, the last page, and the pages around the current page.
fn visible_pages(page: usize, last: usize, siblings: usize) -> Vec<usize> {
    (1..=last)
        .filter(|&value| value == 1 || value == last || value.abs_diff(page) <= siblings)
        .collect()
}

impl RenderOnce for Pagination {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let last = self
            .items
            .iter()
            .map(|item| item.page)
            .max()
            .unwrap_or(1)
            .max(self.total_pages);
        let items = if self.items.is_empty() {
            visible_pages(self.page, last, self.sibling_count)
                .into_iter()
                .map(|page| PaginationItem { page, label: None })
                .collect()
        } else {
            self.items
        };
        let size = length(metrics.control_height_md);
        let on_page_change = self.on_page_change;
        let button = |id: ElementId,
                      page: usize,
                      text: SharedString,
                      name: SharedString,
                      current: bool,
                      disabled: bool,
                      window: &mut Window,
                      cx: &mut App| {
            let id = ElementId::from((self.id.clone(), id.to_string()));
            let focus = window
                .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone();
            let on_page_change = on_page_change.clone();
            let muted = color(palette.surface_muted);
            let button = base::Button::new(id)
                .track_focus(&focus)
                .accessibility_label(name)
                .disabled(disabled)
                .min_w(size)
                .min_h(size)
                .px(length(metrics.space_2))
                .rounded(length(metrics.radius_md))
                .line_height(relative(1.))
                .map(|this| {
                    if current {
                        this.bg(color(palette.accent))
                            .text_color(color(palette.accent_contrast))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    } else {
                        this.text_color(color(palette.text))
                    }
                })
                .cursor(if disabled {
                    CursorStyle::OperationNotAllowed
                } else {
                    CursorStyle::PointingHand
                })
                .when(disabled, |this| this.opacity(0.5))
                .when(!disabled && !current, |this| {
                    this.hover(move |style| style.bg(muted))
                })
                .when(current, |this| {
                    this.a11y_synthetic_children(|node| {
                        node.parent_node().set_aria_current(AriaCurrent::Page);
                    })
                })
                .when_some(
                    on_page_change.filter(|_| !disabled),
                    |this, on_page_change| {
                        this.on_click(move |_, window, cx| on_page_change(page, window, cx))
                    },
                )
                .child(text);
            focus_ring(
                button,
                focus_visible(&focus, window),
                length(metrics.radius_md),
                &theme,
            )
        };
        // A page after the last known page steps back into the range.
        let previous = button(
            "previous".into(),
            self.page.saturating_sub(1).clamp(1, last),
            self.previous_label.clone(),
            self.previous_label,
            false,
            self.page <= 1,
            window,
            cx,
        );
        let next = button(
            "next".into(),
            (self.page + 1).clamp(1, last),
            self.next_label.clone(),
            self.next_label,
            false,
            self.page >= last,
            window,
            cx,
        );
        let mut pages = Vec::new();
        let mut before = None;
        for item in items {
            if before.is_some_and(|before| item.page > before + 1) {
                pages.push(
                    div()
                        .flex()
                        .items_center()
                        .justify_center()
                        .size(size)
                        .text_color(color(palette.text_muted))
                        .child("…")
                        .into_any_element(),
                );
            }
            before = Some(item.page);
            let number = SharedString::from(item.page.to_string());
            let name = item
                .label
                .clone()
                .unwrap_or_else(|| format!("{} {number}", self.page_label).into());
            pages.push(
                button(
                    ElementId::from(item.page),
                    item.page,
                    item.label.unwrap_or(number),
                    name,
                    item.page == self.page,
                    false,
                    window,
                    cx,
                )
                .into_any_element(),
            );
        }
        div()
            .id(self.id.clone())
            .role(Role::Navigation)
            .aria_label(self.label)
            .flex()
            .flex_wrap()
            .items_center()
            .gap(length(metrics.space_1))
            .child(previous)
            .children(pages)
            .child(next)
    }
}

#[cfg(test)]
mod tests {
    use super::visible_pages;

    #[test]
    fn pages_around_the_current_page_are_visible() {
        assert_eq!(visible_pages(10, 20, 2), [1, 8, 9, 10, 11, 12, 20]);
        assert_eq!(visible_pages(1, 3, 1), [1, 2, 3]);
        assert_eq!(visible_pages(9, 1, 1), [1]);
    }
}
