//! A link that covers a card. The content of the card is above it.

use gpui::{
    App, CursorStyle, ElementId, Entity, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window,
    div, prelude::FluentBuilder as _, px,
};

use crate::{
    components::link_item::Follow,
    focus_ring::focus_visible,
    theme::{Theme, color, length},
};

pub(crate) struct CoverLink {
    focus: FocusHandle,
    hovered: Entity<bool>,
}

impl CoverLink {
    pub(crate) fn new(id: &ElementId, window: &mut Window, cx: &mut App) -> Self {
        let focus = window
            .use_keyed_state((id.clone(), "cover-focus"), cx, |_, cx| {
                cx.focus_handle().tab_stop(true)
            })
            .read(cx)
            .clone();
        let hovered = window.use_keyed_state((id.clone(), "cover-hovered"), cx, |_, _| false);
        Self { focus, hovered }
    }

    /// The pointer is on the card or the focus is visible.
    pub(crate) fn hovered(&self, cx: &App) -> bool {
        *self.hovered.read(cx)
    }

    /// The first child of the card, which is `relative`.
    pub(crate) fn render(
        &self,
        id: ElementId,
        name: SharedString,
        radius: f32,
        follow: Follow,
        window: &mut Window,
        cx: &mut App,
    ) -> impl IntoElement + use<> {
        let theme = Theme::current(window, cx);
        let (focus, hovered) = (self.focus.clone(), self.hovered.clone());
        let ring = focus_visible(&self.focus, window);
        let width = px(theme.metrics.focus_width);
        div()
            .id(id)
            .absolute()
            .inset_0()
            .role(Role::Link)
            .aria_label(name)
            .track_focus(&self.focus)
            .cursor(CursorStyle::PointingHand)
            .on_hover(move |over, _, cx| {
                hovered.update(cx, |hovered, cx| {
                    *hovered = *over;
                    cx.notify();
                });
            })
            .on_click(move |event, window, cx| {
                // A press on a control above the link moves the focus to this control.
                if event.is_keyboard() || focus.is_focused(window) {
                    follow(event, window, cx);
                }
            })
            .when(ring, |this| {
                // Around the border of the card.
                this.child(
                    div()
                        .absolute()
                        .inset(-width)
                        .border(width)
                        .border_color(color(theme.palette.focus))
                        .rounded(length(radius + theme.metrics.focus_width)),
                )
            })
    }
}
