pub mod app_shell;
pub mod blue_line;
pub mod button;
pub mod button_group;
mod calendar;
pub mod checkbox;
pub mod checkbox_group;
mod chips;
pub mod choice;
pub mod code;
pub mod color_field;
pub mod combobox;
pub mod container;
mod copy;
pub mod copy_button;
pub mod date_field;
pub mod field;
pub mod field_layout;
pub mod field_list;
mod field_popup;
pub mod field_row;
pub mod fieldset;
pub mod file_upload;
pub mod form;
pub mod grid;
pub mod heading;
pub mod highlight;
pub mod icon_button;
pub mod inline;
mod input_action;
pub mod layout;
pub mod link;
pub mod listbox;
pub mod number_field;
mod option_list;
pub mod password_input;
pub mod radio;
pub mod radio_group;
mod rows;
pub mod scroll_area;
pub mod search_field;
pub mod section;
pub mod segmented_control;
pub mod select;
pub mod separator;
pub mod slider;
pub mod spinner;
pub mod split;
pub mod stack;
pub mod switch;
pub mod tags_input;
pub mod text;
pub mod text_field;
pub mod text_flow;
pub mod text_state;
pub mod textarea;
pub mod theme_toggle;
pub mod time_field;
pub mod toggle_group;
pub mod tooltip;
mod typed_input;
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
