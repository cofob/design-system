//! The cofob design system for gpui.
//!
//! Call [`init`] once, then open windows with [`open_window`].

mod components;
mod focus_ring;
mod focus_target;
mod icon;
mod icons;
mod number;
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
    checkbox::Checkbox,
    checkbox_group::CheckboxGroup,
    choice::Choice,
    code::{Code, CodeCopyMode},
    color_field::{ColorField, ColorFieldLabels},
    combobox::{Combobox, ComboboxEvent, ComboboxLabels, ComboboxState},
    container::{Container, ContainerSize},
    copy_button::CopyButton,
    date_field::{DateField, DateFieldLabels},
    field::Field,
    field_layout::FieldLayout,
    field_list::{FieldList, FieldListLabels, FieldListRow},
    field_row::FieldRow,
    fieldset::Fieldset,
    file_upload::{FileUpload, FileUploadLabels, UploadFile, UploadState},
    form::Form,
    grid::Grid,
    heading::{Heading, HeadingSize},
    highlight::Highlight,
    icon_button::{Badge, IconButton, IconButtonSize, Tone},
    inline::{Inline, Justify},
    layout::{Align, Gap},
    link::{Link, LinkUnderline},
    listbox::{Listbox, ListboxItem},
    number_field::NumberField,
    password_input::PasswordInput,
    radio::Radio,
    radio_group::RadioGroup,
    scroll_area::ScrollArea,
    search_field::SearchField,
    section::{Section, SectionLayout, SectionSurface},
    segmented_control::SegmentedControl,
    select::Select,
    separator::Separator,
    slider::{Slider, SliderLayout},
    spinner::Spinner,
    split::{NarrowSide, SidePosition, Split},
    stack::Stack,
    switch::Switch,
    tags_input::{TagsInput, TagsInputChange, TagsInputLabels, TagsInputState},
    text::{Text, TextTone},
    text_field::TextField,
    text_flow::TextPart,
    text_state::{TextEvent, TextFieldState, TextareaState},
    textarea::Textarea,
    theme_toggle::ThemeToggle,
    time_field::TimeField,
    toggle_group::{ToggleGroup, ToggleGroupItem},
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
