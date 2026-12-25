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

#[cfg(feature = "markdown")]
pub use components::markdown::{
    Markdown, MarkdownComponents, MarkdownFeatures, MarkdownHeading, MarkdownHtml, MarkdownLabels,
    markdown_headings,
};
pub use components::{
    accordion::{Accordion, AccordionItem},
    action_bar::ActionBar,
    alert::{Alert, AlertVariant},
    animated_sticker::{
        AnimatedEmoji, AnimatedSticker, AnimatedStickerModel, AnimatedStickerToggle,
        StickerPlayback, animated_stickers, set_animated_stickers,
    },
    app_shell::{AppShell, AppShellWidth},
    attachment_list::{Attachment, AttachmentLabels, AttachmentList},
    audio_player::{AudioPlayer, AudioPlayerLabels, Playback, PlaybackAction},
    avatar::Avatar,
    badge::{Badge, BadgeVariant},
    bash::{CodeToken, CodeTokenKind, tokenize_bash_command},
    blue_line::BlueLine,
    board::{Board, BoardColumn, BoardItem, BoardLabels, BoardMove, move_board_items},
    breadcrumbs::Breadcrumbs,
    button::{Button, ButtonVariant},
    button_group::ButtonGroup,
    calendar::{Calendar, CalendarLabels},
    card::{Card, CardPadding, CardVariant},
    chat_thread::{
        ChatAuthors, ChatMessage, ChatMessageStatus, ChatMessageVariant, ChatThread,
        ChatThreadHandle, ChatThreadLabels,
    },
    checkbox::Checkbox,
    checkbox_group::CheckboxGroup,
    choice::Choice,
    circular_progress::CircularProgress,
    code::{Code, CodeCopyMode},
    code_block::{CodeBlock, CodeFile},
    color_field::{ColorField, ColorFieldLabels},
    combobox::{Combobox, ComboboxEvent, ComboboxLabels, ComboboxState},
    command_palette::{CommandGroup, CommandItem, CommandPalette},
    confirm_dialog::{ConfirmDialog, ConfirmOptions, confirm_dialog},
    container::{Container, ContainerSize},
    contents::ContentsTracker,
    context_menu::ContextMenu,
    copy_button::CopyButton,
    corner_badge::CornerBadge,
    date_field::{DateField, DateFieldLabels},
    description_list::{DescriptionItem, DescriptionList, DescriptionListLayout},
    dialog::Dialog,
    disclosure::Disclosure,
    drawer::Drawer,
    dropdown_menu::DropdownMenu,
    emoji_picker::{EmojiPicker, EmojiPickerGroup, EmojiPickerItem, EmojiPickerSize},
    empty_state::EmptyState,
    field::Field,
    field_layout::FieldLayout,
    field_list::{FieldList, FieldListLabels, FieldListRow},
    field_row::FieldRow,
    fieldset::Fieldset,
    figure::{CaptionPosition, Figure},
    file_upload::{FileUpload, FileUploadLabels, UploadFile, UploadState},
    form::Form,
    format::{
        ByteUnits, NumberFormat, NumberStyle, RelativeTime, format_bytes, format_duration,
        format_number, format_relative_time,
    },
    grid::Grid,
    heading::{Heading, HeadingSize},
    highlight::Highlight,
    icon_button::{IconButton, IconButtonSize},
    inline::{Inline, Justify},
    inline_emoji::InlineEmoji,
    kbd::Kbd,
    layout::{Align, Gap},
    lightbox::{Lightbox, LightboxLinks},
    line_chart::{
        LineChart, LineChartAxis, LineChartCursorMode, LineChartPoint, LineChartPosition,
        LineChartReference, LineChartSeries, LineChartTimeField, LineChartXType,
    },
    link::{Link, LinkUnderline},
    link_item::LinkItem,
    link_preview::LinkPreview,
    list::{List, ListItem, ListVariant},
    listbox::{Listbox, ListboxItem},
    log::{Log, LogLine, LogTone},
    media_grid::{MediaGrid, MediaGridVariant, MediaItem},
    menu::{MenuEntry, MenuGroup, MenuItem},
    menu_bar::MenuBar,
    message_composer::{MessageComposer, MessageFile, MessageSuggestion, MessageSuggestions},
    message_quote::MessageQuote,
    meter::Meter,
    modal::close_dialog,
    navbar::{Navbar, NavbarCollapse, NavbarMenu, NavbarSurface},
    number_field::NumberField,
    page_links::{PageLink, PageLinks},
    pagination::{Pagination, PaginationItem},
    panel::{Panel, PanelPadding},
    password_input::PasswordInput,
    poll::{Poll, PollLabels, PollOption},
    popover::Popover,
    post_card::{LatestPostCard, PostCard, PostSummary, SearchResultCard},
    progress::Progress,
    prose::{Prose, ProseItem, ProseList, ProseSize, ProseText},
    radio::Radio,
    radio_group::RadioGroup,
    reactions::{Reaction, Reactions},
    responsive_image::ResponsiveImage,
    rich_text_editor::{
        RichTextEditor, RichTextEditorLabels, RichTextFormat, RichTextToolbarButton,
        RichTextToolbarItem,
    },
    scroll_area::ScrollArea,
    search_field::SearchField,
    section::{Section, SectionLayout, SectionSurface},
    segmented_control::SegmentedControl,
    select::Select,
    separator::Separator,
    sidebar::{Sidebar, SidebarGroup},
    skeleton::{Skeleton, SkeletonVariant},
    slider::{Slider, SliderLayout},
    sparkline::Sparkline,
    spinner::Spinner,
    split::{NarrowSide, SidePosition, Split},
    splitter::{Splitter, SplitterPane, SplitterSize, SplitterValue},
    stack::Stack,
    stat::{Stat, StatTrend, TrendDirection, TrendTone},
    status_bar::StatusBar,
    status_indicator::StatusIndicator,
    stepper::{StepState, Stepper, StepperItem},
    sticker::Sticker,
    swatch::Swatch,
    switch::Switch,
    tab_nav::TabNav,
    table::{
        Table, TableBody, TableCell, TableColumn, TableEmpty, TableHeaderTone, TableRow,
        TableSkeleton, TableSort, TableSortHeader, TableVerticalAlign,
    },
    table_of_contents::{ContentsItem, TableOfContents},
    table_selection::{TableCheckbox, TableSelection},
    tabs::{TabItem, Tabs, TabsActivation},
    tag::Tag,
    tags_input::{TagsInput, TagsInputChange, TagsInputLabels, TagsInputState},
    terminal_code_block::{TerminalCodeBlock, TerminalEntry},
    text::{Text, TextTone},
    text_field::TextField,
    text_flow::TextPart,
    text_marks::TextMark,
    text_state::{TextEvent, TextFieldState, TextareaState},
    textarea::Textarea,
    theme_toggle::ThemeToggle,
    time_field::TimeField,
    timeline::{Timeline, TimelineItem},
    toast::{Toast, ToastId, ToastPosition, ToastProvider, ToastViewport},
    toggle_group::{ToggleGroup, ToggleGroupItem},
    tone::Tone,
    tooltip::{Side, Tooltip},
    tree::Tree,
    tree_items::{
        TreeAction, TreeDirection, TreeItem, TreeMove, TreePlace, find_tree_move, move_tree_items,
    },
    trigger::Trigger,
    uptime_bar::{UptimeBar, UptimePeriod},
    video_player::{VideoPlayer, VideoSource},
    voice_recorder::{VoiceRecorder, VoiceRecorderLabels, VoiceRecorderState},
};
pub use icon::Icon;
pub use scope::{DensityExt, Scoped, ThemeProvider};
pub use theme::{ColorMode, Density, Size, Theme, color, length};
pub use window::open_window;

use gpui::{App, FontFallbacks, Styled};
use std::{borrow::Cow, sync::LazyLock};

/// The font family of the design system.
pub const FONT_FAMILY: &str = "Manrope";

/// Fonts for signs that Manrope does not have, such as ⌘ and ✓.
///
/// Without names, gpui on Linux chooses the font of a semibold sign by the order of the font files on the disk, which is
/// different on each machine.
static SIGN_FONTS: LazyLock<Option<FontFallbacks>> = LazyLock::new(|| {
    let families = [
        "DejaVu Sans",
        "DejaVu Sans Mono",
        "Noto Sans Symbols",
        "Noto Sans Symbols 2",
        "Noto Sans Symbols2",
        "FreeSans",
    ];
    cfg!(any(target_os = "linux", target_os = "freebsd"))
        .then(|| FontFallbacks::from_fonts(families.map(String::from).into()))
});

/// Sets the fonts for signs. Use it for each element that shows a sign as text.
pub(crate) fn sign_fonts<E: Styled>(mut element: E) -> E {
    element.text_style().font_fallbacks.clone_from(&SIGN_FONTS);
    element
}

/// Takes a font for code that the system has. gpui stops the application if it finds no font at all.
#[cfg(any(target_os = "linux", target_os = "freebsd"))]
fn set_code_font(cx: &mut App) {
    let families = [
        "DejaVu Sans Mono",
        "Noto Sans Mono",
        "Liberation Mono",
        "Adwaita Mono",
        "Ubuntu Sans Mono",
        "Ubuntu Mono",
    ];
    let fonts = cx.text_system().all_font_names();
    let family = families
        .into_iter()
        .find(|family| fonts.iter().any(|font| font == family));
    gpui_kit::base::Theme::global_mut(cx).tokens.typography.mono =
        family.unwrap_or(FONT_FAMILY).into();
}

/// Loads the fonts and sets the theme. Call it before you open a window.
pub fn init(cx: &mut App) {
    gpui_kit::base::init(cx);
    let fonts: [&'static [u8]; 6] = [
        include_bytes!("../fonts/Manrope-Regular.ttf"),
        include_bytes!("../fonts/Manrope-Medium.ttf"),
        include_bytes!("../fonts/Manrope-SemiBold.ttf"),
        include_bytes!("../fonts/Manrope-Bold.ttf"),
        include_bytes!("../fonts/Manrope-Italic.ttf"),
        include_bytes!("../fonts/Manrope-BoldItalic.ttf"),
    ];
    cx.text_system()
        .add_fonts(fonts.map(Cow::Borrowed).into())
        .expect("the Manrope fonts are valid");
    #[cfg(any(target_os = "linux", target_os = "freebsd"))]
    set_code_font(cx);
    theme::init(cx);
    window::init(cx);
}
