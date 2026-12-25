pub mod app_shell;
pub mod blue_line;
pub mod button;
pub mod button_group;
pub mod code;
pub mod container;
mod copy;
pub mod copy_button;
mod field;
pub mod grid;
pub mod heading;
pub mod highlight;
pub mod icon_button;
pub mod inline;
pub mod layout;
pub mod link;
pub mod scroll_area;
pub mod section;
pub mod separator;
pub mod spinner;
pub mod split;
pub mod stack;
pub mod switch;
pub mod text;
pub mod text_field;
pub mod text_flow;
pub mod theme_toggle;
pub mod tooltip;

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
