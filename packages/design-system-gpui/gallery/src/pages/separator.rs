use cofob_design_system::{Button, ButtonVariant, Inline, Link, Separator, Stack, Text};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Stack::new()
        .child(Text::new("Account settings"))
        .child(Separator::horizontal())
        .child(Text::new("Notification settings"));
    let vertical = Inline::new()
        .child(Button::new("undo", "Undo").variant(ButtonVariant::Ghost))
        .child(Separator::vertical())
        .child(Button::new("publish", "Publish").variant(ButtonVariant::Ghost));
    let decorative = Inline::new()
        .child(Link::new("privacy", "Privacy"))
        .child(Separator::vertical().decorative(true))
        .child(Link::new("terms", "Terms"));

    page(window, cx)
        .child(wide_example("Basic", basic))
        .child(example("Vertical", vertical))
        .child(example("Decorative", decorative))
}
