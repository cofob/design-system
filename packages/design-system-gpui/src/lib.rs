//! The cofob design system for gpui.
//!
//! Call [`init`] once, then open windows with [`open_window`].

mod components;
mod focus_ring;
mod icon;
mod icons;
mod scope;
mod shortcut;
mod theme;
pub mod tokens;
mod window;

pub use components::{
    app_shell::{AppShell, AppShellWidth},
    blue_line::BlueLine,
    button::{Button, ButtonVariant},
    button_group::ButtonGroup,
    code::{Code, CodeCopyMode},
    container::{Container, ContainerSize},
    copy_button::CopyButton,
    grid::Grid,
    heading::{Heading, HeadingSize},
    highlight::Highlight,
    icon_button::{Badge, IconButton, IconButtonSize, Tone},
    inline::{Inline, Justify},
    layout::{Align, Gap},
    link::{Link, LinkUnderline},
    scroll_area::ScrollArea,
    section::{Section, SectionLayout, SectionSurface},
    separator::Separator,
    spinner::Spinner,
    split::{NarrowSide, SidePosition, Split},
    stack::Stack,
    switch::Switch,
    text::{Text, TextTone},
    text_field::{TextField, TextFieldEvent, TextFieldState},
    text_flow::TextPart,
    theme_toggle::ThemeToggle,
    tooltip::Side,
};
pub use icon::Icon;
pub use scope::{DensityExt, Scoped, ThemeProvider};
pub use theme::{ColorMode, Density, Size, Theme, color, length};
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
