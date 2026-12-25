//! A row of places that the pointer and the keyboard read, like a range input.

use std::{cell::Cell, rc::Rc};

use gpui::{
    App, Canvas, HitboxBehavior, MouseButton, MouseDownEvent, MouseMoveEvent, MouseUpEvent, Pixels,
    Point, Styled as _, Window, canvas,
};

/// What the pointer does. The numbers are parts of the width from 0 to 1.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Pointer {
    Press(f32),
    /// The pointer moves over the row, or anywhere after a press.
    Move(f32),
    Leave,
    Release,
}

/// Fills its parent and reports the pointer.
pub(crate) fn pointer_track(
    pressed: Rc<Cell<bool>>,
    report: impl Fn(Pointer, &mut Window, &mut App) + 'static,
) -> Canvas<gpui::Hitbox> {
    let report = Rc::new(report);
    canvas(
        |bounds, window, _| window.insert_hitbox(bounds, HitboxBehavior::Normal),
        move |bounds, hitbox, window, _| {
            let part = move |position: Point<Pixels>| {
                ((position.x - bounds.left()) / bounds.size.width.max(gpui::px(1.))).clamp(0., 1.)
            };
            window.on_mouse_event({
                let (report, pressed, hitbox) = (report.clone(), pressed.clone(), hitbox.clone());
                move |event: &MouseDownEvent, phase, window, cx| {
                    if phase.bubble()
                        && event.button == MouseButton::Left
                        && hitbox.is_hovered(window)
                    {
                        pressed.set(true);
                        report(Pointer::Press(part(event.position)), window, cx);
                    }
                }
            });
            window.on_mouse_event({
                let (report, pressed) = (report.clone(), pressed.clone());
                move |event: &MouseMoveEvent, phase, window, cx| {
                    if !phase.bubble() {
                        return;
                    }
                    if pressed.get() && !event.dragging() {
                        pressed.set(false);
                    }
                    let pointer = if pressed.get() || hitbox.is_hovered(window) {
                        Pointer::Move(part(event.position))
                    } else {
                        Pointer::Leave
                    };
                    report(pointer, window, cx);
                }
            });
            window.on_mouse_event(move |_: &MouseUpEvent, phase, window, cx| {
                if phase.bubble() && pressed.replace(false) {
                    report(Pointer::Release, window, cx);
                }
            });
        },
    )
    .absolute()
    .top_0()
    .left_0()
    .size_full()
}

/// The place that the key goes to, with the keys of a range input.
pub(crate) fn moved(key: &str, index: usize, count: usize) -> Option<usize> {
    let last = count.checked_sub(1)?;
    let page = (count / 10).max(1);
    Some(match key {
        "left" | "down" => index.saturating_sub(1),
        "right" | "up" => (index + 1).min(last),
        "pagedown" => index.saturating_sub(page),
        "pageup" => (index + page).min(last),
        "home" => 0,
        "end" => last,
        _ => return None,
    })
}
