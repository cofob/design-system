//! The button with a cross in a chip and in a tag.

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FocusHandle, Hsla, InteractiveElement as _,
    IntoElement, ParentElement as _, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    focus_ring::{focus_ring, focus_visible},
    icon::Icon,
    icons,
    theme::{Theme, length},
};

#[expect(clippy::too_many_arguments)]
pub(crate) fn remove_button(
    id: impl Into<ElementId>,
    label: SharedString,
    focus: &FocusHandle,
    disabled: bool,
    color: Hsla,
    on_click: impl Fn(&mut Window, &mut App) + 'static,
    window: &Window,
    cx: &App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let metrics = theme.metrics;
    let button = base::Button::new(id)
        .track_focus(focus)
        .accessibility_label(label)
        .disabled(disabled)
        .size(length(metrics.icon_6))
        .rounded_full()
        .cursor(if disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .when(disabled, |this| this.opacity(0.5))
        .when(!disabled, |this| {
            this.hover(|style| style.bg(color.opacity(0.12)))
        })
        .on_click(move |_, window, cx| on_click(window, cx))
        .child(Icon::new(icons::CROSS).size(10.));
    div()
        .flex_none()
        .my(length((metrics.icon_4 - metrics.icon_6) / 2.))
        .mr(-length(metrics.space_1_5))
        .child(focus_ring(
            button,
            focus_visible(focus, window),
            length(metrics.icon_6 / 2.),
            &theme,
        ))
        .into_any_element()
}
