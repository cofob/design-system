use gpui::{AnyView, App, Window};

use crate::example::stateless;

/// The pages in the order of the list. `state` pages have a view, the others only show their examples.
macro_rules! pages {
    ($($category:literal {
        $($module:ident $id:literal $title:literal $kind:ident $sizes:literal $dark:literal,)*
    })*) => {
        $($(mod $module;)*)*

        pub const PAGES: &[Page] = &[$($(Page {
            category: $category,
            id: $id,
            title: $title,
            sizes: $sizes,
            dark: $dark,
            open: pages!($kind $module),
        },)*)*];
    };
    (state $module:ident) => { $module::open };
    (plain $module:ident) => { |_, cx| stateless($module::examples, cx) };
}

pub struct Page {
    /// The title above the page in the sidebar.
    pub category: &'static str,
    pub id: &'static str,
    pub title: &'static str,
    /// Whether the sizes change with the density.
    pub sizes: bool,
    /// Whether the page has colors that no other page shows. Only these pages have a stored dark image.
    pub dark: bool,
    pub open: fn(&mut Window, &mut App) -> AnyView,
}

pages! {
    "Foundation and layout" {
        theme_provider "theme-provider" "ThemeProvider" plain false true,
        theme_toggle "theme-toggle" "ThemeToggle" state false false,
        app_shell "app-shell" "AppShell" plain false false,
        heading "heading" "Heading" plain true false,
        text "text" "Text" plain true true,
        link "link" "Link" plain false true,
        prose "prose" "Prose" plain false false,
        code "code" "Code" state true true,
        highlight "highlight" "Highlight" state false true,
        container "container" "Container" plain false false,
        section "section" "Section" plain false false,
        stack "stack" "Stack" plain true false,
        inline "inline" "Inline" state false false,
        grid "grid" "Grid" plain false false,
        split "split" "Split" plain false false,
        splitter "splitter" "Splitter" plain false false,
        panel "panel" "Panel" plain true false,
        status_bar "status-bar" "StatusBar" plain false false,
        action_bar "action-bar" "ActionBar" plain false false,
        separator "separator" "Separator" plain false false,
    }
    "Actions and forms" {
        button "button" "Button" state true true,
        icon_button "icon-button" "IconButton" state true false,
        button_group "button-group" "ButtonGroup" state false false,
        form "form" "Form" plain true true,
        field "field" "Field" plain true false,
        fieldset "fieldset" "Fieldset" plain true false,
        field_layout "field-layout" "FieldLayout" plain true false,
        field_row "field-row" "FieldRow" plain true false,
        field_list "field-list" "FieldList" state true false,
        text_field "text-field" "TextField" plain true true,
        textarea "textarea" "Textarea" plain true false,
        rich_text_editor "rich-text-editor" "RichTextEditor" plain false false,
        password_input "password-input" "PasswordInput" plain true false,
        search_field "search-field" "SearchField" plain true false,
        date_field "date-field" "DateField" plain true true,
        time_field "time-field" "TimeField" plain true false,
        select "select" "Select" plain true false,
        checkbox "checkbox" "Checkbox" plain true true,
        switch "switch" "Switch" state true true,
        radio "radio" "Radio" plain true false,
        radio_group "radio-group" "RadioGroup" plain false false,
        combobox "combobox" "Combobox" plain true true,
        listbox "listbox" "Listbox" plain true true,
        tags_input "tags-input" "TagsInput" plain true false,
        file_upload "file-upload" "FileUpload" plain true true,
        slider "slider" "Slider" plain true true,
        segmented_control "segmented-control" "SegmentedControl" plain true true,
        toggle_group "toggle-group" "ToggleGroup" plain true true,
        checkbox_group "checkbox-group" "CheckboxGroup" plain false false,
        number_field "number-field" "NumberField" plain true false,
        color_field "color-field" "ColorField" plain true true,
        copy_button "copy-button" "CopyButton" state false false,
    }
    "Display and feedback" {
        badge "badge" "Badge" plain false true,
        status_indicator "status-indicator" "StatusIndicator" plain false false,
        tag "tag" "Tag" plain false false,
        alert "alert" "Alert" plain true true,
        card "card" "Card" plain false true,
        empty_state "empty-state" "EmptyState" plain false false,
        code_block "code-block" "CodeBlock" plain false true,
        markdown "markdown" "Markdown" state false false,
        terminal_code_block "terminal-code-block" "TerminalCodeBlock" plain false true,
        log "log" "Log" plain false true,
        table "table" "Table" plain true true,
        table_sort_header "table-sort-header" "TableSortHeader" plain false false,
        table_selection "table-selection" "TableSelection" plain false false,
        table_checkbox "table-checkbox" "TableCheckbox" plain false false,
        table_skeleton "table-skeleton" "TableSkeleton" plain false false,
        table_empty "table-empty" "TableEmpty" plain false false,
        description_list "description-list" "DescriptionList" plain true false,
        list "list" "List" plain true false,
        tree "tree" "Tree" plain true false,
        board "board" "Board" plain false false,
        calendar "calendar" "Calendar" state false false,
        stat "stat" "Stat" plain true false,
        sparkline "sparkline" "Sparkline" plain false false,
        line_chart "line-chart" "LineChart" state false false,
        swatch "swatch" "Swatch" plain false false,
        format_number "format-number" "FormatNumber" plain false false,
        format_bytes "format-bytes" "FormatBytes" plain false false,
        relative_time "relative-time" "RelativeTime" plain false false,
        timeline "timeline" "Timeline" plain false false,
        kbd "kbd" "Kbd" plain false true,
        progress "progress" "Progress" plain false false,
        meter "meter" "Meter" plain false true,
        uptime_bar "uptime-bar" "UptimeBar" plain false false,
        spinner "spinner" "Spinner" state true false,
        circular_progress "circular-progress" "CircularProgress" plain true false,
        skeleton "skeleton" "Skeleton" plain false true,
        audio_player "audio-player" "AudioPlayer" plain false true,
        video_player "video-player" "VideoPlayer" plain false false,
    }
    "Navigation and interaction" {
        pagination "pagination" "Pagination" plain true false,
        page_links "page-links" "PageLinks" plain false false,
        breadcrumbs "breadcrumbs" "Breadcrumbs" plain false false,
        stepper "stepper" "Stepper" plain false true,
        table_of_contents "table-of-contents" "TableOfContents" state false false,
        sidebar "sidebar" "Sidebar" plain false false,
        command_palette "command-palette" "CommandPalette" plain false false,
        dialog "dialog" "Dialog" plain false true,
        confirm_dialog "confirm-dialog" "ConfirmDialog" plain false false,
        drawer "drawer" "Drawer" plain false false,
        popover "popover" "Popover" plain false false,
        dropdown_menu "dropdown-menu" "DropdownMenu" plain false false,
        context_menu "context-menu" "ContextMenu" plain false false,
        menu_bar "menu-bar" "MenuBar" plain true false,
        tabs "tabs" "Tabs" plain true true,
        tab_nav "tab-nav" "TabNav" plain false false,
        accordion "accordion" "Accordion" plain false false,
        disclosure "disclosure" "Disclosure" plain false false,
        tooltip "tooltip" "Tooltip" plain false false,
        toast_provider "toast-provider" "ToastProvider" plain false false,
        toast_viewport "toast-viewport" "ToastViewport" plain false false,
    }
    "Brand and content" {
        blue_line "blue-line" "BlueLine" plain false false,
        navbar "navbar" "Navbar" plain false false,
        post_card "post-card" "PostCard" plain false false,
        latest_post_card "latest-post-card" "LatestPostCard" plain false false,
        search_result_card "search-result-card" "SearchResultCard" plain false false,
        responsive_image "responsive-image" "ResponsiveImage" plain false true,
        avatar "avatar" "Avatar" plain true true,
        inline_emoji "inline-emoji" "InlineEmoji" plain false false,
        media_grid "media-grid" "MediaGrid" plain false false,
        lightbox "lightbox" "Lightbox" plain false false,
        figure "figure" "Figure" plain false false,
        chat_thread "chat-thread" "ChatThread" plain false false,
        message_composer "message-composer" "MessageComposer" plain false false,
        message_quote "message-quote" "MessageQuote" plain false true,
        reactions "reactions" "Reactions" plain false false,
        poll "poll" "Poll" plain false false,
        link_preview "link-preview" "LinkPreview" plain false false,
        attachment_list "attachment-list" "AttachmentList" plain false false,
        emoji_picker "emoji-picker" "EmojiPicker" state false false,
        voice_recorder "voice-recorder" "VoiceRecorder" plain false false,
        sticker "sticker" "Sticker" plain false true,
        animated_sticker "animated-sticker" "AnimatedSticker" plain false false,
        animated_emoji "animated-emoji" "AnimatedEmoji" plain false false,
        animated_sticker_toggle "animated-sticker-toggle" "AnimatedStickerToggle" plain false false,
    }
}
