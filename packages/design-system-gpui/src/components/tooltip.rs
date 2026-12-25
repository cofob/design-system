//! A short text next to an element.

use std::time::Duration;

use gpui::{
    AnyElement, App, AppContext as _, Bounds, Context, ElementId, Entity, InteractiveElement as _,
    IntoElement, ParentElement as _, Pixels, Render, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
    relative,
};
use gpui_kit::base::{self, ElementExt as _, Placement, TooltipOverlay, TooltipRequest};

use crate::{
    components::modal::keyed_focus,
    focus_ring::{focus_ring, focus_visible},
    scope::{self, scoped},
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
pub(crate) struct TooltipText {
    pub(crate) text: SharedString,
    pub(crate) shortcut: Option<SharedString>,
    pub(crate) side: Side,
    /// The time until it opens under the pointer.
    pub(crate) delay: Option<Duration>,
}

impl Render for TooltipText {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        div()
            .id("tooltip")
            .role(Role::Tooltip)
            .aria_label(self.text.clone())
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
    hovered: bool,
}

/// Shows a tooltip after the pointer rests on the element, and at once when the element has the focus ring.
/// Screen readers do not get it, because it repeats the name of the element.
pub(crate) fn tooltip(
    id: &ElementId,
    child: impl IntoElement,
    content: TooltipText,
    focused: bool,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let Some(overlay) = overlay(window, cx).filter(|_| !scope::values().tooltip) else {
        return child.into_any_element();
    };
    let state = window.use_keyed_state((id.clone(), "tooltip"), cx, |_, _| Trigger::default());
    let gap = length(Theme::current(window, cx).metrics.space_2).to_pixels(window.rem_size());
    let show = {
        let (state, overlay) = (state.clone(), overlay.clone());
        move |at_once: bool, window: &mut Window, cx: &mut App| {
            let (side, delay) = (content.side, content.delay);
            let content = cx.new(|_| content.clone());
            let request =
                TooltipRequest::new(state.read(cx).bounds, move |_, _| content.clone().into())
                    .with_placement(side.into())
                    .with_offset(gap);
            let request = match delay {
                _ if at_once => request.with_show_delay(Duration::ZERO),
                Some(delay) => request.with_show_delay(delay),
                None => request,
            };
            overlay.update(cx, |overlay, cx| overlay.request_show(request, window, cx));
        }
    };
    if state.read(cx).focused != focused {
        state.update(cx, |state, _| state.focused = focused);
        let (show, overlay, state) = (show.clone(), overlay.clone(), state.clone());
        window.defer(cx, move |window, cx| {
            if focused {
                show(true, window, cx);
            } else if !state.read(cx).hovered {
                overlay.update(cx, |overlay, cx| overlay.hide(cx));
            }
        });
    }
    let hide = overlay.clone();
    let escape = overlay.clone();
    let pointer = state.clone();
    div()
        .id((id.clone(), "tooltip"))
        .flex()
        .on_prepaint(move |bounds, _, cx| state.update(cx, |state, _| state.bounds = bounds))
        .on_hover(move |hovered, window, cx| {
            pointer.update(cx, |state, _| state.hovered = *hovered);
            if *hovered {
                show(false, window, cx);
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

/// Shows a short text after the pointer rests on the element, and at once when the keyboard focus is in it.
#[derive(IntoElement)]
pub struct Tooltip {
    id: ElementId,
    content: SharedString,
    placement: Side,
    delay: Duration,
    name: Option<SharedString>,
    child: AnyElement,
}

impl Tooltip {
    pub fn new(
        id: impl Into<ElementId>,
        content: impl Into<SharedString>,
        child: impl IntoElement,
    ) -> Self {
        Self {
            id: id.into(),
            content: content.into(),
            placement: Side::Top,
            delay: Duration::from_secs(1),
            name: None,
            child: child.into_any_element(),
        }
    }

    /// The default is above the element.
    pub fn placement(mut self, placement: Side) -> Self {
        self.placement = placement;
        self
    }

    /// The time that the pointer rests on the element. The default is one second.
    pub fn delay(mut self, delay: Duration) -> Self {
        self.delay = delay;
        self
    }

    /// Lets the keyboard reach a child that is not a control, such as a number. The label is its name for screen
    /// readers.
    pub fn focusable(mut self, label: impl Into<SharedString>) -> Self {
        self.name = Some(label.into());
        self
    }
}

impl RenderOnce for Tooltip {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let focus = keyed_focus(&self.id, "focus", window, cx);
        let focused = focus.contains_focused(window, cx) && window.last_input_was_keyboard();
        let theme = Theme::current(window, cx);
        let ring = self.name.is_some() && focus_visible(&focus, window);
        let child = div()
            .id((self.id.clone(), "content"))
            .role(Role::Group)
            .aria_description(self.content.clone())
            .track_focus(&focus.tab_stop(self.name.is_some()))
            .when_some(self.name, |this, name| this.aria_label(name))
            .child(scoped(self.child, |values| values.tooltip = true));
        let child = focus_ring(child, ring, length(theme.metrics.radius_xs), &theme);
        let text = TooltipText {
            text: self.content,
            shortcut: None,
            side: self.placement,
            delay: Some(self.delay),
        };
        tooltip(&self.id, child, text, focused, window, cx)
    }
}
