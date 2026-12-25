use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window,
    accesskit::AriaCurrent, div, prelude::FluentBuilder as _,
};

use crate::{
    Link, LinkUnderline,
    components::link_item::LinkItem,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The path to the current page. The last item is the current page.
#[derive(IntoElement)]
pub struct Breadcrumbs {
    id: ElementId,
    label: SharedString,
    items: Vec<LinkItem>,
}

impl Breadcrumbs {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = LinkItem>) -> Self {
        Self {
            id: id.into(),
            label: "Breadcrumb".into(),
            items: items.into_iter().collect(),
        }
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }
}

impl RenderOnce for Breadcrumbs {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let font_size = theme.font_size(metrics.font_sm, window);
        let gap = length(metrics.space_2);
        let last = self.items.len().saturating_sub(1);
        let items = self.items.into_iter().enumerate().map(|(index, item)| {
            div()
                .id(index)
                .role(Role::ListItem)
                .aria_position_in_set(index)
                .aria_size_of_set(last + 1)
                .flex()
                .items_center()
                .gap(gap)
                .min_w_0()
                .map(|this| {
                    if index == last {
                        this.child(
                            div()
                                .id("current")
                                .role(Role::Label)
                                .aria_value(item.label.clone())
                                .a11y_synthetic_children(|node| {
                                    node.parent_node().set_aria_current(AriaCurrent::Page);
                                })
                                .min_w_0()
                                .truncate()
                                .text_color(color(palette.text_strong))
                                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                                .child(item.label),
                        )
                    } else {
                        let follow = item.follow();
                        this.child(
                            Link::new("link", item.label)
                                .quiet(true)
                                .underline(LinkUnderline::Always)
                                .on_click(move |event, window, cx| follow(event, window, cx)),
                        )
                        .child(div().text_color(color(palette.text_subtle)).child("/"))
                    }
                })
        });
        // The gap between two lines keeps the links large enough for a finger.
        let line = metrics.font_sm.large * metrics.line_height_normal;
        div()
            .id(self.id)
            .role(Role::Navigation)
            .aria_label(self.label)
            .child(
                div()
                    .id("list")
                    .role(Role::List)
                    .flex()
                    .flex_wrap()
                    .items_center()
                    .gap_x(gap)
                    .gap_y(length((metrics.target_size - line).max(metrics.space_1)))
                    .text_size(font_size)
                    .text_color(color(palette.text_muted))
                    .children(items),
            )
    }
}
