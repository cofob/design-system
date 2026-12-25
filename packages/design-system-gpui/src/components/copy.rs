//! What all copy buttons do.

use std::{rc::Rc, time::Duration};

use gpui::{
    App, ClipboardItem, ElementId, Entity, InteractiveElement as _, IntoElement, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Task, Window, accesskit::Live, div,
};

/// How long the check mark stays.
pub(crate) const RESET_AFTER: Duration = Duration::from_millis(1800);

pub(crate) type CopyHandler = Rc<dyn Fn(bool, &mut Window, &mut App)>;

#[derive(Default)]
pub(crate) struct Copied {
    pub(crate) copied: bool,
    reset: Option<Task<()>>,
}

pub(crate) fn state(id: &ElementId, window: &mut Window, cx: &mut App) -> Entity<Copied> {
    window.use_keyed_state((id.clone(), "copied"), cx, |_, _| Copied::default())
}

/// Copies the text, and tells the handler now and after the reset.
pub(crate) fn copy(
    state: &Entity<Copied>,
    text: &SharedString,
    reset_after: Duration,
    handler: Option<CopyHandler>,
    window: &mut Window,
    cx: &mut App,
) {
    cx.write_to_clipboard(ClipboardItem::new_string(text.to_string()));
    let weak = state.downgrade();
    let reset = window.spawn(cx, {
        let handler = handler.clone();
        async move |cx| {
            cx.background_executor().timer(reset_after).await;
            cx.update(|window, cx| {
                let reset = weak.update(cx, |state, cx| {
                    state.copied = false;
                    cx.notify();
                });
                if let (Ok(()), Some(handler)) = (reset, handler) {
                    handler(false, window, cx);
                }
            })
            .ok();
        }
    });
    state.update(cx, |state, cx| {
        state.copied = true;
        state.reset = Some(reset);
        cx.notify();
    });
    if let Some(handler) = handler {
        handler(true, window, cx);
    }
}

/// A message that screen readers speak when it appears.
pub(crate) fn announcement(id: ElementId, message: SharedString) -> impl IntoElement {
    div()
        .id((id, "announcement"))
        // It takes no space in a layout with gaps.
        .absolute()
        .role(Role::Status)
        .aria_label(message)
        .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
}
