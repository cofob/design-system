use gpui::{AnyView, App, Window};

use crate::example::stateless;

/// The pages in the order of the list. `state` pages have a view, the others only show their examples.
macro_rules! pages {
    ($($module:ident $id:literal $title:literal $kind:ident $sizes:literal,)*) => {
        $(mod $module;)*

        pub const PAGES: &[Page] = &[$(Page {
            id: $id,
            title: $title,
            sizes: $sizes,
            open: pages!($kind $module),
        }),*];
    };
    (state $module:ident) => { $module::open };
    (plain $module:ident) => { |_, cx| stateless($module::examples, cx) };
}

pub struct Page {
    pub id: &'static str,
    pub title: &'static str,
    /// Whether the sizes change with the density.
    pub sizes: bool,
    pub open: fn(&mut Window, &mut App) -> AnyView,
}

pages! {
    theme_provider "theme-provider" "ThemeProvider" plain false,
    theme_toggle "theme-toggle" "ThemeToggle" state false,
    app_shell "app-shell" "AppShell" plain false,
    container "container" "Container" plain false,
    section "section" "Section" plain false,
    stack "stack" "Stack" plain true,
    inline "inline" "Inline" state false,
    grid "grid" "Grid" plain false,
    split "split" "Split" plain false,
    separator "separator" "Separator" plain false,
    heading "heading" "Heading" plain true,
    text "text" "Text" plain true,
    link "link" "Link" plain false,
    code "code" "Code" state true,
    highlight "highlight" "Highlight" state false,
    blue_line "blue-line" "BlueLine" plain false,
    button "button" "Button" state true,
    icon_button "icon-button" "IconButton" state true,
    button_group "button-group" "ButtonGroup" state false,
    copy_button "copy-button" "CopyButton" state false,
    form "form" "Form" plain true,
    field "field" "Field" plain true,
    fieldset "fieldset" "Fieldset" plain true,
    field_layout "field-layout" "FieldLayout" plain true,
    field_row "field-row" "FieldRow" plain true,
    field_list "field-list" "FieldList" state true,
    text_field "text-field" "TextField" plain true,
    textarea "textarea" "Textarea" plain true,
    password_input "password-input" "PasswordInput" plain true,
    search_field "search-field" "SearchField" plain true,
    tags_input "tags-input" "TagsInput" plain true,
    checkbox "checkbox" "Checkbox" plain true,
    checkbox_group "checkbox-group" "CheckboxGroup" plain false,
    radio "radio" "Radio" plain true,
    radio_group "radio-group" "RadioGroup" plain false,
    select "select" "Select" plain true,
    combobox "combobox" "Combobox" plain true,
    listbox "listbox" "Listbox" plain true,
    segmented_control "segmented-control" "SegmentedControl" plain true,
    toggle_group "toggle-group" "ToggleGroup" plain true,
    switch "switch" "Switch" state true,
    slider "slider" "Slider" plain true,
    number_field "number-field" "NumberField" plain true,
    date_field "date-field" "DateField" plain true,
    time_field "time-field" "TimeField" plain true,
    color_field "color-field" "ColorField" plain true,
    file_upload "file-upload" "FileUpload" plain true,
    spinner "spinner" "Spinner" state true,
}
