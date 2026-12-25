use gpui::{
    AnyElement, App, AvailableSpace, Bounds, Element, ElementId, FocusHandle, GlobalElementId,
    InspectorElementId, IntoElement, LayoutId, ParentElement as _, Pixels, Rems, Styled as _,
    Window, div, px,
};
use gpui_kit::base::{POPUP_PRIORITY, layer_priority};

use crate::{
    scope,
    theme::{ROOT_FONT_SIZE, Theme, color},
};

/// Whether a control shows its focus ring: it has the focus, and the last input came from the keyboard.
pub(crate) fn focus_visible(focus: &FocusHandle, window: &Window) -> bool {
    focus.is_focused(window) && window.last_input_was_keyboard()
}

/// Draws the focus ring around an element. The ring takes no space in the layout.
pub(crate) fn focus_ring(
    child: impl IntoElement,
    visible: bool,
    radius: Rems,
    theme: &Theme,
) -> FocusRing {
    FocusRing {
        child: child.into_any_element(),
        visible,
        radius,
        theme: *theme,
    }
}

pub(crate) struct FocusRing {
    child: AnyElement,
    visible: bool,
    radius: Rems,
    theme: Theme,
}

impl FocusRing {
    fn ring(&self, control: Bounds<Pixels>, window: &Window) -> (Bounds<Pixels>, AnyElement) {
        let scale = window.rem_size() / ROOT_FONT_SIZE;
        let width = scale * self.theme.metrics.focus_width;
        let extent = width + scale * self.theme.metrics.focus_offset;
        let bounds = control.dilate(extent);
        let radius = self.radius.to_pixels(window.rem_size()) + extent;
        let ring = div().size_full().child(
            div()
                .w(bounds.size.width)
                .h(bounds.size.height)
                .rounded(radius)
                .border(width)
                .border_color(color(self.theme.palette.focus)),
        );
        (bounds, ring.into_any_element())
    }
}

impl Element for FocusRing {
    type RequestLayoutState = ();
    type PrepaintState = Option<AnyElement>;

    fn id(&self) -> Option<ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, ()) {
        (self.child.request_layout(window, cx), ())
    }

    fn prepaint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        control: Bounds<Pixels>,
        _: &mut (),
        window: &mut Window,
        cx: &mut App,
    ) -> Option<AnyElement> {
        self.child.prepaint(window, cx);
        if !self.visible {
            return None;
        }
        let (bounds, mut ring) = self.ring(control, window);
        ring.layout_as_root(bounds.size.map(AvailableSpace::Definite), window, cx);

        // A scroll area clips at its edge, and focus moves a control to that edge. When the whole control is
        // visible, the ring is drawn above the scroll area. Otherwise it is clipped together with the control.
        let clip = window.content_mask().bounds;
        let tolerance = px(0.5);
        let control_visible = control.left() >= clip.left() - tolerance
            && control.top() >= clip.top() - tolerance
            && control.right() <= clip.right() + tolerance
            && control.bottom() <= clip.bottom() + tolerance;
        if control_visible {
            let layer = if scope::values().popup {
                POPUP_PRIORITY + 1
            } else {
                0
            };
            window.defer_draw(ring, bounds.origin, layer_priority(layer), None);
            None
        } else {
            ring.prepaint_at(bounds.origin, window, cx);
            Some(ring)
        }
    }

    fn paint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        _: Bounds<Pixels>,
        _: &mut (),
        ring: &mut Option<AnyElement>,
        window: &mut Window,
        cx: &mut App,
    ) {
        self.child.paint(window, cx);
        if let Some(ring) = ring {
            ring.paint(window, cx);
        }
    }
}
