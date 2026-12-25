use gpui::{AnyView, App, Window};

mod button;
mod switch;
mod text_field;

pub struct Page {
    pub id: &'static str,
    pub title: &'static str,
    pub open: fn(&mut Window, &mut App) -> AnyView,
}

pub const PAGES: &[Page] = &[
    Page {
        id: "button",
        title: "Button",
        open: button::open,
    },
    Page {
        id: "text-field",
        title: "TextField",
        open: text_field::open,
    },
    Page {
        id: "switch",
        title: "Switch",
        open: switch::open,
    },
];
