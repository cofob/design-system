pub mod accordion;
pub mod action_bar;
pub mod alert;
pub mod animated_sticker;
pub mod app_shell;
pub mod attachment_list;
pub mod avatar;
pub mod badge;
pub mod bash;
pub mod blue_line;
pub mod board;
pub mod breadcrumbs;
pub mod button;
pub mod button_group;
pub mod calendar;
pub mod card;
pub mod chat_thread;
pub mod checkbox;
pub mod checkbox_group;
mod chips;
pub mod choice;
pub mod circular_progress;
pub mod code;
pub mod code_block;
pub mod code_copy;
pub mod color_field;
pub mod combobox;
pub mod command_palette;
pub mod confirm_dialog;
pub mod container;
pub mod contents;
pub mod context_menu;
mod copy;
pub mod copy_button;
pub mod corner_badge;
mod cover_link;
pub mod date_field;
mod date_month;
pub mod description_list;
pub mod dialog;
pub mod disclosure;
pub mod drawer;
pub mod dropdown_menu;
pub mod emoji_picker;
pub mod empty_state;
pub mod field;
pub mod field_layout;
pub mod field_list;
mod field_popup;
pub mod field_row;
pub mod fieldset;
pub mod figure;
pub mod file_upload;
pub mod floating;
pub mod form;
pub mod format;
pub mod grid;
pub mod heading;
pub mod highlight;
pub mod icon_button;
pub mod inline;
pub mod inline_emoji;
mod input_action;
pub mod kbd;
pub mod layout;
pub mod line_chart;
pub mod link;
pub mod link_item;
pub mod link_preview;
pub mod list;
pub mod listbox;
pub mod log;
#[cfg(feature = "markdown")]
pub mod markdown;
pub mod menu;
pub mod menu_bar;
pub mod message_composer;
pub mod message_quote;
pub mod meter;
pub mod modal;
pub mod navbar;
pub mod number_field;
pub mod open_state;
mod option_list;
pub mod page_links;
pub mod pagination;
pub mod panel;
pub mod password_input;
mod picture;
mod pointer_track;
pub mod poll;
pub mod popover;
pub mod progress;
pub mod prose;
pub mod radio;
pub mod radio_group;
pub mod reactions;
mod remove_button;
pub mod responsive_image;
mod rows;
mod rows_area;
pub mod scroll_area;
pub mod search_field;
pub mod section;
pub mod segmented_control;
pub mod select;
pub mod selectable;
pub mod separator;
pub mod sidebar;
pub mod skeleton;
pub mod slider;
pub mod sparkline;
pub mod spinner;
pub mod split;
pub mod splitter;
pub mod stack;
pub mod stat;
pub mod status_bar;
pub mod status_indicator;
pub mod stepper;
pub mod sticker;
pub mod swatch;
pub mod switch;
pub mod tab_nav;
pub mod table;
pub mod table_of_contents;
pub mod table_selection;
pub mod tabs;
pub mod tag;
pub mod tags_input;
pub mod terminal;
pub mod terminal_code_block;
pub mod text;
pub mod text_field;
pub mod text_flow;
mod text_marks;
pub mod text_state;
pub mod textarea;
pub mod theme_toggle;
pub mod time_field;
pub mod timeline;
pub mod toast;
pub mod toggle_group;
pub mod tone;
pub mod tooltip;
pub mod tree;
pub mod tree_items;
pub mod trigger;
mod typed_input;
pub mod uptime_bar;
mod value;

/// Children and styles for an element with the fields `children` and `style`.
macro_rules! children_and_styles {
    ($name:ident) => {
        impl gpui::ParentElement for $name {
            fn extend(&mut self, elements: impl IntoIterator<Item = gpui::AnyElement>) {
                self.children.extend(elements);
            }
        }

        impl gpui::Styled for $name {
            fn style(&mut self) -> &mut gpui::StyleRefinement {
                &mut self.style
            }
        }
    };
}
use children_and_styles;
