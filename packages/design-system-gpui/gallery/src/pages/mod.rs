use gpui::{AnyView, App, Window};

use crate::example::stateless;

/// The pages in the order of the list. `state` pages have a view, the others only show their examples.
macro_rules! pages {
    ($($module:ident $id:literal $title:literal $kind:ident $sizes:literal $dark:literal,)*) => {
        $(mod $module;)*

        pub const PAGES: &[Page] = &[$(Page {
            id: $id,
            title: $title,
            sizes: $sizes,
            dark: $dark,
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
    /// Whether the page has colors that no other page shows. Only these pages have a stored dark image.
    pub dark: bool,
    pub open: fn(&mut Window, &mut App) -> AnyView,
}

pages! {
    theme_provider "theme-provider" "ThemeProvider" plain false true,
    theme_toggle "theme-toggle" "ThemeToggle" state false false,
    app_shell "app-shell" "AppShell" plain false false,
    container "container" "Container" plain false false,
    section "section" "Section" plain false false,
    stack "stack" "Stack" plain true false,
    inline "inline" "Inline" state false false,
    grid "grid" "Grid" plain false false,
    split "split" "Split" plain false false,
    separator "separator" "Separator" plain false false,
    heading "heading" "Heading" plain true false,
    text "text" "Text" plain true true,
    link "link" "Link" plain false true,
    code "code" "Code" state true true,
    highlight "highlight" "Highlight" state false true,
    blue_line "blue-line" "BlueLine" plain false false,
    button "button" "Button" state true true,
    icon_button "icon-button" "IconButton" state true false,
    button_group "button-group" "ButtonGroup" state false false,
    copy_button "copy-button" "CopyButton" state false false,
    form "form" "Form" plain true true,
    field "field" "Field" plain true false,
    fieldset "fieldset" "Fieldset" plain true false,
    field_layout "field-layout" "FieldLayout" plain true false,
    field_row "field-row" "FieldRow" plain true false,
    field_list "field-list" "FieldList" state true false,
    text_field "text-field" "TextField" plain true true,
    textarea "textarea" "Textarea" plain true false,
    password_input "password-input" "PasswordInput" plain true false,
    search_field "search-field" "SearchField" plain true false,
    tags_input "tags-input" "TagsInput" plain true false,
    checkbox "checkbox" "Checkbox" plain true true,
    checkbox_group "checkbox-group" "CheckboxGroup" plain false false,
    radio "radio" "Radio" plain true false,
    radio_group "radio-group" "RadioGroup" plain false false,
    select "select" "Select" plain true false,
    combobox "combobox" "Combobox" plain true true,
    listbox "listbox" "Listbox" plain true true,
    segmented_control "segmented-control" "SegmentedControl" plain true true,
    toggle_group "toggle-group" "ToggleGroup" plain true true,
    switch "switch" "Switch" state true true,
    slider "slider" "Slider" plain true true,
    number_field "number-field" "NumberField" plain true false,
    date_field "date-field" "DateField" plain true true,
    time_field "time-field" "TimeField" plain true false,
    color_field "color-field" "ColorField" plain true true,
    file_upload "file-upload" "FileUpload" plain true true,
    spinner "spinner" "Spinner" state true false,
    badge "badge" "Badge" plain false true,
    status_indicator "status-indicator" "StatusIndicator" plain false false,
    tag "tag" "Tag" plain false false,
    alert "alert" "Alert" plain true true,
    card "card" "Card" plain false true,
    empty_state "empty-state" "EmptyState" plain false false,
    description_list "description-list" "DescriptionList" plain true false,
    stat "stat" "Stat" plain true false,
    swatch "swatch" "Swatch" plain false false,
    format_number "format-number" "FormatNumber" plain false false,
    format_bytes "format-bytes" "FormatBytes" plain false false,
    relative_time "relative-time" "RelativeTime" plain false false,
    timeline "timeline" "Timeline" plain false false,
    kbd "kbd" "Kbd" plain false true,
    progress "progress" "Progress" plain false false,
    meter "meter" "Meter" plain false true,
    circular_progress "circular-progress" "CircularProgress" plain true false,
    skeleton "skeleton" "Skeleton" plain false true,
    responsive_image "responsive-image" "ResponsiveImage" plain false true,
    avatar "avatar" "Avatar" plain true true,
    splitter "splitter" "Splitter" plain false false,
    panel "panel" "Panel" plain true false,
    status_bar "status-bar" "StatusBar" plain false false,
    action_bar "action-bar" "ActionBar" plain false false,
    log "log" "Log" plain false true,
    table "table" "Table" plain true true,
    table_sort_header "table-sort-header" "TableSortHeader" plain false false,
    table_selection "table-selection" "TableSelection" plain false false,
    table_checkbox "table-checkbox" "TableCheckbox" plain false false,
    table_skeleton "table-skeleton" "TableSkeleton" plain false false,
    table_empty "table-empty" "TableEmpty" plain false false,
    list "list" "List" plain true false,
    tree "tree" "Tree" plain true false,
}
