//! The small button in a field.

use gpui::{
    App, CursorStyle, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, accesskit::Toggled,
    prelude::FluentBuilder as _, px,
};
use gpui_kit::base;

use crate::{
    focus_ring::{focus_ring, focus_visible},
    icon::Icon,
    theme::{ROOT_FONT_SIZE, Size, Theme, color, length},
};

pub(crate) struct InputAction {
    pub(crate) id: ElementId,
    pub(crate) label: SharedString,
    pub(crate) icon: &'static str,
    pub(crate) pressed: Option<bool>,
    pub(crate) disabled: bool,
    pub(crate) size: Size,
    pub(crate) icon_size: Option<f32>,
}

pub(crate) fn input_action<F: Fn(&mut Window, &mut App) + 'static>(
    action: InputAction,
    on_click: F,
    window: &mut Window,
    cx: &mut App,
) -> impl IntoElement + use<F> {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let disabled = action.disabled;
    let focus = window
        .use_keyed_state((action.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let ring = focus_visible(&focus, window);
    let side = match action.size {
        Size::Sm => 24.,
        _ => metrics.control_height_xs,
    };
    let height = side.min(theme.control_height(action.size).0 * ROOT_FONT_SIZE - 2.);
    let button = base::Button::new(action.id)
        .track_focus(&focus)
        .accessibility_label(action.label)
        .disabled(disabled)
        .when_some(action.pressed, |this, pressed| {
            this.aria_toggled(if pressed {
                Toggled::True
            } else {
                Toggled::False
            })
        })
        .flex_none()
        .w(length(side))
        .h(length(height))
        .my(px(-4.))
        .mr(-length(metrics.space_1_5))
        .rounded(length(metrics.radius_sm))
        .text_color(color(palette.text_muted))
        .cursor(if disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .when(!disabled, |this| {
            this.hover(|style| {
                style
                    .bg(color(palette.accent_soft))
                    .text_color(color(palette.accent))
            })
        })
        .on_click(move |_, window, cx| on_click(window, cx))
        .child(Icon::new(action.icon).size(action.icon_size.unwrap_or(metrics.icon_4_5)));
    focus_ring(button, ring, length(metrics.radius_sm), &theme)
}
