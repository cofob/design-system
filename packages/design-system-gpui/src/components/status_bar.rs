use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::text_flow::{TextPart, line},
    scope,
    theme::{Theme, color, length, tabular_numbers},
};

/// Short facts in one line. If there is no space, the last items disappear first, and the items at the end stay.
#[derive(IntoElement)]
pub struct StatusBar {
    id: ElementId,
    label: SharedString,
    items: Vec<TextPart>,
    end: Vec<TextPart>,
}

impl StatusBar {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Status".into(),
            items: Vec::new(),
            end: Vec::new(),
        }
    }

    /// The name for screen readers. The default is "Status".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Adds text, or an element with [`TextPart::element`].
    pub fn item(mut self, item: impl Into<TextPart>) -> Self {
        self.items.push(item.into());
        self
    }

    /// Adds an item at the end of the bar.
    pub fn end(mut self, item: impl Into<TextPart>) -> Self {
        self.end.push(item.into());
        self
    }
}

impl RenderOnce for StatusBar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let height = length(metrics.row_height_sm);
        // The items that have no space go to the next line, which is not visible.
        let group = || {
            div()
                .flex()
                .flex_wrap()
                .h(height)
                .min_w_0()
                .overflow_hidden()
                .gap_x(length(metrics.space_4))
        };
        let items = |name: &'static str, items: Vec<TextPart>| {
            items
                .into_iter()
                .enumerate()
                .map(|(index, item)| {
                    div()
                        .flex()
                        .items_center()
                        .h(height)
                        .max_w_full()
                        .child(line((name, index), div().max_w_full().truncate(), item))
                        .into_any_element()
                })
                .collect::<Vec<AnyElement>>()
        };
        div()
            .id(self.id)
            .role(Role::Group)
            .font_features(tabular_numbers())
            .aria_label(self.label)
            .flex()
            .min_w_0()
            .when(!scope::values().panel_footer, |this| this.w_full())
            // The bar replaces the line and the space around the bottom of a panel.
            .when(scope::values().panel_footer, |this| {
                this.m(length(-metrics.space_2))
                    .mt(length(-(metrics.space_2 + 1.)))
            })
            .gap(length(metrics.space_4))
            .px(length(metrics.space_3))
            .border_t_1()
            .border_color(color(palette.border))
            .bg(color(palette.surface))
            .text_size(theme.font_size(metrics.font_xs, window))
            .text_color(color(palette.text_muted))
            .child(group().flex_1().children(items("item", self.items)))
            .when(!self.end.is_empty(), |this| {
                this.child(group().flex_none().children(items("end", self.end)))
            })
    }
}
