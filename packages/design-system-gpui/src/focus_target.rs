use gpui::{App, FocusHandle, Window};

/// Moves the focus from the handle of the application to the control. The control keeps an own handle, because it
/// also works without the handle of the application.
pub(crate) fn forward_focus(
    target: Option<&FocusHandle>,
    control: &FocusHandle,
    window: &mut Window,
    cx: &mut App,
) {
    if target.is_some_and(|target| target.is_focused(window)) {
        let control = control.clone();
        window.defer(cx, move |window, cx| control.focus(window, cx));
    }
}

/// Adds the method that connects a control with a handle of the application.
macro_rules! focus_target {
    ($name:ident) => {
        impl $name {
            /// The control takes the focus when this handle gets it. Give the same handle to the errors of a
            /// [`crate::Form`] or to a [`crate::Field`].
            pub fn focus_handle(mut self, focus: &gpui::FocusHandle) -> Self {
                self.focus_target = Some(focus.clone());
                self
            }
        }
    };
}
pub(crate) use focus_target;
