//! Whether a dialog, a popover, or a menu is open, and where the focus was before.

use std::rc::Rc;

use gpui::{
    AnyElement, App, Bounds, Context, ElementId, Entity, FocusHandle, InteractiveElement as _,
    IntoElement, MouseDownEvent, ParentElement as _, Pixels, Styled as _, Subscription, Window,
    div,
};
use gpui_kit::base::ElementExt as _;

use crate::components::disclosure::OpenHandler;

pub(crate) type Handler = Rc<dyn Fn(&mut Window, &mut App)>;

pub(crate) struct OpenState {
    open: bool,
    /// The last drawn value of `open`.
    shown: bool,
    controlled: bool,
    /// Escape and a click outside do nothing.
    pub(crate) locked: bool,
    /// The element that opens.
    pub(crate) focus: FocusHandle,
    back: Option<FocusHandle>,
    /// The place of the element that opens it.
    pub(crate) trigger: Bounds<Pixels>,
    /// Whether it was open before the press on the trigger, which can close it.
    pressed: Option<bool>,
    on_change: Option<OpenHandler>,
    _focus_out: Option<Subscription>,
}

/// How a component gives and gets the open state.
#[derive(Clone, Default)]
pub(crate) struct OpenProps {
    pub(crate) open: Option<bool>,
    pub(crate) default_open: bool,
    pub(crate) on_change: Option<OpenHandler>,
}

/// The builder functions for the open state.
macro_rules! open_props {
    ($name:ident) => {
        impl $name {
            pub fn open(mut self, open: bool) -> Self {
                self.opening.open = Some(open);
                self
            }

            pub fn default_open(mut self, default_open: bool) -> Self {
                self.opening.default_open = default_open;
                self
            }

            pub fn on_open_change(
                mut self,
                handler: impl Fn(bool, &mut gpui::Window, &mut gpui::App) + 'static,
            ) -> Self {
                self.opening.on_change = Some(std::rc::Rc::new(handler));
                self
            }
        }
    };
}
pub(crate) use open_props;

impl OpenState {
    fn new(open: bool, cx: &mut Context<Self>) -> Self {
        Self {
            open,
            shown: false,
            controlled: false,
            locked: false,
            focus: cx.focus_handle(),
            back: None,
            trigger: Bounds::default(),
            pressed: None,
            on_change: None,
            _focus_out: None,
        }
    }

    pub(crate) fn keyed(
        id: &ElementId,
        props: OpenProps,
        window: &mut Window,
        cx: &mut App,
    ) -> Entity<Self> {
        let state = window.use_keyed_state((id.clone(), "open"), cx, |_, cx| {
            Self::new(props.default_open, cx)
        });
        state.update(cx, |state, _| {
            state.controlled = props.open.is_some();
            state.open = props.open.unwrap_or(state.open);
            state.on_change = props.on_change;
        });
        state
    }

    /// Closes when the focus leaves.
    pub(crate) fn close_on_focus_out(state: &Entity<Self>, window: &mut Window, cx: &mut App) {
        if state.read(cx)._focus_out.is_some() {
            return;
        }
        state.update(cx, |this, cx| {
            let focus = this.focus.clone();
            this._focus_out = Some(cx.on_focus_out(&focus, window, |_, _, window, cx| {
                let state = cx.entity();
                window.defer(cx, move |window, cx| {
                    if !state.read(cx).focus.contains_focused(window, cx) {
                        Self::set(&state, false, window, cx);
                    }
                });
            }));
        });
    }

    pub(crate) fn is_open(&self) -> bool {
        self.open
    }

    /// Moves the focus after the state changed. Returns whether it is open and whether that is new.
    pub(crate) fn sync(
        state: &Entity<Self>,
        first: &FocusHandle,
        window: &mut Window,
        cx: &mut App,
    ) -> (bool, bool) {
        let this = state.read(cx);
        let (open, changed) = (this.open, this.open != this.shown);
        if !changed {
            return (open, false);
        }
        let focus = if open {
            let back = window.focused(cx);
            state.update(cx, |state, _| state.back = back);
            Some(first.clone())
        } else {
            Self::take_back(state, window, cx)
        };
        state.update(cx, |state, _| state.shown = open);
        if let Some(focus) = focus {
            window.defer(cx, move |window, cx| focus.focus(window, cx));
        }
        (open, true)
    }

    /// The element that gets the focus back, if the focus did not move elsewhere.
    fn take_back(state: &Entity<Self>, window: &Window, cx: &mut App) -> Option<FocusHandle> {
        let inside = state.read(cx).focus.contains_focused(window, cx);
        let nowhere = window.focused(cx).is_none();
        let back = state.update(cx, |state, _| state.back.take());
        back.filter(|_| inside || nowhere)
    }

    pub(crate) fn set(state: &Entity<Self>, open: bool, window: &mut Window, cx: &mut App) {
        if state.read(cx).open == open {
            return;
        }
        // The focus returns first, so that the handler can open something that remembers it.
        if !open && let Some(back) = Self::take_back(state, window, cx) {
            back.focus(window, cx);
        }
        let on_change = state.update(cx, |state, cx| {
            if !state.controlled {
                state.open = open;
            }
            // If the owner keeps it open, it gets the focus again.
            state.shown &= open;
            cx.notify();
            state.on_change.clone()
        });
        if let Some(on_change) = on_change {
            on_change(open, window, cx);
        }
        window.refresh();
    }

    /// Closes it for the person.
    pub(crate) fn dismiss(state: &Entity<Self>, window: &mut Window, cx: &mut App) {
        if !state.read(cx).locked {
            Self::set(state, false, window, cx);
        }
    }

    /// A function that opens and closes it.
    pub(crate) fn toggle(state: &Entity<Self>) -> impl Fn(&mut Window, &mut App) + 'static {
        let state = state.clone();
        move |window, cx| {
            let was_open = state.update(cx, |state, _| state.pressed.take().unwrap_or(state.open));
            Self::set(&state, !was_open, window, cx);
        }
    }

    /// Closes it after a press outside of the element and of its trigger.
    pub(crate) fn press_outside(
        state: &Entity<Self>,
        position: gpui::Point<Pixels>,
        window: &mut Window,
        cx: &mut App,
    ) {
        if !state.read(cx).trigger.contains(&position) {
            Self::set(state, false, window, cx);
        }
    }

    /// Follows the place of the element that opens it.
    pub(crate) fn track(
        state: &Entity<Self>,
    ) -> impl Fn(Bounds<Pixels>, &mut Window, &mut App) + 'static {
        let state = state.clone();
        move |bounds, _, cx| {
            if state.read(cx).trigger != bounds {
                state.update(cx, |state, cx| {
                    state.trigger = bounds;
                    if state.open {
                        cx.notify();
                    }
                });
            }
        }
    }

    /// Keeps whether it is open, because the press can already close it before the click.
    pub(crate) fn remember_press(
        state: &Entity<Self>,
    ) -> impl Fn(&MouseDownEvent, &mut Window, &mut App) + 'static {
        let state = state.clone();
        move |_, _, cx| state.update(cx, |state, _| state.pressed = Some(state.open))
    }

    /// The trigger with its place.
    pub(crate) fn anchor(state: &Entity<Self>, trigger: impl IntoElement) -> AnyElement {
        div()
            .flex()
            .flex_none()
            .max_w_full()
            .on_prepaint(Self::track(state))
            .capture_any_mouse_down(Self::remember_press(state))
            .child(trigger)
            .into_any_element()
    }
}
