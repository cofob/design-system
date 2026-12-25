//! The name of a button that shows only an icon.

use gpui::{
    AnyElement, App, AppContext as _, Bounds, Context, ElementId, Entity, InteractiveElement as _,
    IntoElement, ParentElement as _, Pixels, Render, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base::{self, ElementExt as _, Placement, TooltipOverlay, TooltipRequest};

use crate::{
    shortcut,
    theme::{Theme, color, length, shadow},
    tokens::{SHADOW_SM_DARK, SHADOW_SM_LIGHT},
    window::Surface,
};

/// A side of an element.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Side {
    #[default]
    Top,
    Right,
    Bottom,
    Left,
}

impl From<Side> for Placement {
    fn from(side: Side) -> Self {
        match side {
            Side::Top => Self::Top,
            Side::Right => Self::Right,
            Side::Bottom => Self::Bottom,
            Side::Left => Self::Left,
        }
    }
}

/// The text of a tooltip.
#[derive(Clone)]
pub(crate) struct Tooltip {
    pub(crate) text: SharedString,
    pub(crate) shortcut: Option<SharedString>,
    pub(crate) side: Side,
}

impl Render for Tooltip {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        div()
            .flex()
            .gap(length(metrics.space_2))
            .max_w(length(288.))
            .px(length(metrics.space_2))
            .py(length(metrics.space_1_5))
            .rounded(length(metrics.radius_sm))
            .bg(color(palette.surface_inverse))
            .shadow(shadow(if theme.dark {
                SHADOW_SM_DARK
            } else {
                SHADOW_SM_LIGHT
            }))
            .text_size(length(metrics.font_sm.large))
            .line_height(relative(metrics.line_height_snug))
            .text_color(color(palette.text_inverse))
            .child(self.text.clone())
            .when_some(self.shortcut.clone(), |this, keys| {
                this.child(div().opacity(0.8).child(shortcut::format(&keys)))
            })
    }
}

#[derive(Default)]
struct Trigger {
    bounds: Bounds<Pixels>,
    focused: bool,
}

/// Shows a tooltip after the pointer rests on the element, and at once when the element has the focus ring.
/// Screen readers do not get it, because it repeats the name of the element.
pub(crate) fn tooltip(
    id: &ElementId,
    child: impl IntoElement,
    content: Tooltip,
    focused: bool,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let Some(overlay) = overlay(window, cx) else {
        return child.into_any_element();
    };
    let state = window.use_keyed_state((id.clone(), "tooltip"), cx, |_, _| Trigger::default());
    let gap = length(Theme::current(window, cx).metrics.space_2).to_pixels(window.rem_size());
    let show = {
        let (state, overlay) = (state.clone(), overlay.clone());
        move |window: &mut Window, cx: &mut App| {
            let side = content.side;
            let content = cx.new(|_| content.clone());
            let request =
                TooltipRequest::new(state.read(cx).bounds, move |_, _| content.clone().into())
                    .with_placement(side.into())
                    .with_offset(gap);
            overlay.update(cx, |overlay, cx| overlay.request_show(request, window, cx));
        }
    };
    if state.read(cx).focused != focused {
        state.update(cx, |state, _| state.focused = focused);
        let (show, overlay) = (show.clone(), overlay.clone());
        window.defer(cx, move |window, cx| {
            if focused {
                show(window, cx);
            } else {
                overlay.update(cx, |overlay, cx| overlay.hide(cx));
            }
        });
    }
    let hide = overlay.clone();
    let escape = overlay.clone();
    div()
        .id((id.clone(), "tooltip"))
        .flex()
        .on_prepaint(move |bounds, _, cx| state.update(cx, |state, _| state.bounds = bounds))
        .on_hover(move |hovered, window, cx| {
            if *hovered {
                show(window, cx);
            } else {
                overlay.update(cx, |overlay, cx| overlay.request_hide(window, cx));
            }
        })
        .on_any_mouse_down(move |_, _, cx| hide.update(cx, |overlay, cx| overlay.hide(cx)))
        .on_key_down(move |event, _, cx| {
            if event.keystroke.key == "escape" {
                escape.update(cx, |overlay, cx| overlay.hide(cx));
            }
        })
        .child(child)
        .into_any_element()
}

fn overlay(window: &Window, cx: &App) -> Option<Entity<TooltipOverlay>> {
    let surface = base::Root::read(window, cx).plugin::<Surface>()?;
    Some(surface.read(cx).tooltips.clone())
}
