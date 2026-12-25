//! The cofob design system for gpui.
//!
//! Call [`init`] once, then open windows with [`open_window`].

mod components;
mod focus_ring;
mod icon;
mod theme;
mod theme_provider;
pub mod tokens;
mod window;

pub use components::{
    button::{Button, ButtonVariant},
    scroll_area::ScrollArea,
    switch::Switch,
    text_field::{TextField, TextFieldEvent, TextFieldState},
};
pub use icon::Icon;
pub use theme::{ColorMode, Density, Size, Theme, color, length};
pub use theme_provider::ThemeProvider;
pub use window::open_window;

use gpui::App;
use std::borrow::Cow;

/// The font family of the design system.
pub const FONT_FAMILY: &str = "Manrope";

/// Loads the fonts and sets the theme. Call it before you open a window.
pub fn init(cx: &mut App) {
    gpui_kit::base::init(cx);
    let fonts: [&'static [u8]; 4] = [
        include_bytes!("../fonts/Manrope-Regular.ttf"),
        include_bytes!("../fonts/Manrope-Medium.ttf"),
        include_bytes!("../fonts/Manrope-SemiBold.ttf"),
        include_bytes!("../fonts/Manrope-Bold.ttf"),
    ];
    cx.text_system()
        .add_fonts(fonts.map(Cow::Borrowed).into())
        .expect("the Manrope fonts are valid");
    theme::init(cx);
    window::init(cx);
}
