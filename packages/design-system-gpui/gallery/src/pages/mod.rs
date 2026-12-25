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
    text_field "text-field" "TextField" state true,
    switch "switch" "Switch" state true,
    spinner "spinner" "Spinner" state true,
}
