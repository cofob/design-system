use gpui::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    scope,
    theme::{Theme, color, length},
};

/// Buttons for a form, below the area that scrolls. The children are before the buttons.
#[derive(IntoElement, Default)]
pub struct ActionBar {
    actions: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

impl ActionBar {
    pub fn new() -> Self {
        Self::default()
    }

    /// Adds a button at the end of the bar.
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.actions.push(action.into_any_element());
        self
    }
}

impl ParentElement for ActionBar {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for ActionBar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let in_panel = scope::values().panel_footer;
        div()
            .flex()
            .flex_none()
            .flex_wrap()
            .items_center()
            .justify_between()
            .w_full()
            .gap_x(length(metrics.space_4))
            .gap_y(length(metrics.space_2))
            .when(in_panel, |this| this.pl(length(metrics.space_1)))
            .when(!in_panel, |this| {
                this.py(length(metrics.space_3))
                    .border_t_1()
                    .border_color(color(theme.palette.border))
                    .bg(color(theme.palette.canvas))
            })
            .when(!self.children.is_empty(), |this| {
                this.child(div().min_w_0().children(self.children))
            })
            .when(!self.actions.is_empty(), |this| {
                this.child(
                    div()
                        .flex()
                        .flex_wrap()
                        .ml_auto()
                        .gap(length(metrics.space_2))
                        .children(self.actions),
                )
            })
    }
}
