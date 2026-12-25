//! Values that the application or the component keeps.

use gpui::{App, ElementId, SharedString, Window};

/// The value that the application sets, or the value that the component keeps, and a function that changes it.
/// The function does nothing when the application sets the value.
pub(crate) fn value<T: Clone + 'static>(
    id: &ElementId,
    value: Option<T>,
    default: impl FnOnce() -> T,
    window: &mut Window,
    cx: &mut App,
) -> (T, impl Fn(T, &mut App) + Clone + 'static) {
    let controlled = value.is_some();
    let state = window.use_keyed_state((id.clone(), "value"), cx, |_, _| default());
    let current = value.unwrap_or_else(|| state.read(cx).clone());
    let set = move |value: T, cx: &mut App| {
        if !controlled {
            state.update(cx, |state, cx| {
                *state = value;
                cx.notify();
            });
        }
    };
    (current, set)
}

/// Adds or removes a value of a group with several values.
pub(crate) fn toggled(values: &[SharedString], value: &SharedString) -> Vec<SharedString> {
    if values.contains(value) {
        values
            .iter()
            .filter(|known| *known != value)
            .cloned()
            .collect()
    } else {
        values.iter().chain([value]).cloned().collect()
    }
}
