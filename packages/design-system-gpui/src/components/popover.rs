use std::rc::Rc;

use gpui::{
    AnyElement, App, Bounds, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    KeyDownEvent, ParentElement, RenderOnce, Role, StatefulInteractiveElement as _, Styled as _,
    Window,
};
use gpui_kit::base::actions::Cancel;

use crate::{
    components::{
        floating::{Place, floating, panel},
        modal::{PANEL_CONTEXT, enter, with_trigger},
        open_state::{OpenProps, OpenState, open_props},
        tooltip::Side,
        trigger::{Opens, Trigger},
    },
    theme::{Theme, length},
    tokens::DURATION_NORMAL,
};

/// A small panel next to the button that opens it. For a list of actions, use a [`crate::DropdownMenu`].
#[derive(IntoElement)]
pub struct Popover {
    id: ElementId,
    trigger: Trigger,
    opening: OpenProps,
    placement: Side,
    first_focus: Option<FocusHandle>,
    children: Vec<AnyElement>,
}

open_props!(Popover);

impl Popover {
    pub fn new(id: impl Into<ElementId>, trigger: impl Into<Trigger>) -> Self {
        Self {
            id: id.into(),
            trigger: trigger.into(),
            opening: OpenProps::default(),
            placement: Side::Bottom,
            first_focus: None,
            children: Vec::new(),
        }
    }

    /// The default is below the button.
    pub fn placement(mut self, placement: Side) -> Self {
        self.placement = placement;
        self
    }

    /// The control in the panel that gets the focus when it opens. The default is the panel.
    pub(crate) fn first_focus(mut self, focus: FocusHandle) -> Self {
        self.first_focus = Some(focus);
        self
    }
}

impl ParentElement for Popover {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Popover {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let rem = window.rem_size();
        let state = OpenState::keyed(&self.id, self.opening, window, cx);
        OpenState::close_on_focus_out(&state, window, cx);
        let focus = state.read(cx).focus.clone();
        let (open, _) = OpenState::sync(
            &state,
            self.first_focus.as_ref().unwrap_or(&focus),
            window,
            cx,
        );
        let name = self.trigger.name();
        let trigger = OpenState::anchor(
            &state,
            self.trigger.render(
                &self.id,
                Opens {
                    popup: None,
                    open,
                    shortcut: None,
                    on_press: Rc::new(OpenState::toggle(&state)),
                },
            ),
        );
        let anchor = state.read(cx).trigger;
        let layer = (open && anchor != Bounds::default()).then(|| {
            let max = length(384.)
                .to_pixels(rem)
                .min(window.viewport_size().width - length(32.).to_pixels(rem));
            let content = panel(&theme)
                .id((self.id.clone(), "panel"))
                .role(Role::Dialog)
                .aria_label(name)
                .key_context(PANEL_CONTEXT)
                .track_focus(&focus)
                .tab_stop(false)
                .min_w(length(192. * metrics.density_scale))
                .max_w(max)
                .p(length(metrics.space_4))
                .on_action({
                    let state = state.clone();
                    move |_: &Cancel, window, cx| OpenState::set(&state, false, window, cx)
                })
                .on_key_down({
                    let state = state.clone();
                    move |event: &KeyDownEvent, window, cx| {
                        if event.keystroke.key == "escape" {
                            cx.stop_propagation();
                            OpenState::set(&state, false, window, cx);
                        }
                    }
                })
                .on_mouse_down_out(move |event, window, cx| {
                    OpenState::press_outside(&state, event.position, window, cx);
                })
                .children(self.children);
            let content = appear(
                (self.id.clone(), "enter").into(),
                content,
                metrics.space_1,
                cx,
            );
            let gap = length(metrics.space_2).to_pixels(rem);
            floating(Place::Side(anchor, self.placement, gap), content).into_any_element()
        });
        with_trigger(self.id, Some(trigger), layer)
    }
}

/// Lets a small panel appear from above.
pub(crate) fn appear<E: IntoElement + gpui::Styled + 'static>(
    id: ElementId,
    element: E,
    distance: f32,
    cx: &App,
) -> AnyElement {
    enter(id, element, DURATION_NORMAL, cx, move |element, rest| {
        element.relative().top(-length(distance * rest))
    })
}
