//! The list of a select and a combobox.

use std::rc::Rc;

use gpui::{
    AnyElement, App, CursorStyle, ElementId, InteractiveElement as _, IntoElement,
    ParentElement as _, Role, ScrollHandle, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base::{A11yDisabledExt as _, TestSupportExt as _};

use crate::{
    components::{choice::Choice, radio_group::option_id, scroll_area::scrollbar},
    icon::Icon,
    icons,
    theme::{Theme, color, length, mix, shadow},
    tokens::{FONT_WEIGHT_SEMIBOLD, SHADOW_MD_DARK, SHADOW_MD_LIGHT},
};

/// The largest height of the list in pixels.
const MAX_HEIGHT: f32 = 240.;

type IndexHandler = Rc<dyn Fn(usize, &mut Window, &mut App)>;

pub(crate) struct OptionList<'a> {
    pub(crate) id: ElementId,
    pub(crate) label: SharedString,
    pub(crate) options: &'a [Choice],
    /// The highlighted option.
    pub(crate) active: Option<usize>,
    pub(crate) selected: &'a [SharedString],
    /// Several options can be selected.
    pub(crate) multiple: bool,
    /// The text in place of the options.
    pub(crate) message: SharedString,
    pub(crate) scroll: ScrollHandle,
    pub(crate) width: gpui::Pixels,
    pub(crate) on_highlight: IndexHandler,
    pub(crate) on_choose: IndexHandler,
}

/// Puts the options of a group next to each other.
pub(crate) fn grouped(options: &[Choice]) -> Vec<Choice> {
    let mut groups: Vec<&Option<SharedString>> = Vec::new();
    for option in options {
        if !groups.contains(&&option.group) {
            groups.push(&option.group);
        }
    }
    groups
        .into_iter()
        .flat_map(|group| options.iter().filter(move |option| option.group == *group))
        .cloned()
        .collect()
}

/// The next option that is not disabled, or the first one at the other end.
pub(crate) fn step(options: &[Choice], from: Option<usize>, forward: bool) -> Option<usize> {
    let count = options.len();
    let start = match (from, forward) {
        (Some(from), _) => from,
        (None, true) => count.checked_sub(1)?,
        (None, false) => 0,
    };
    (1..=count)
        .map(|offset| {
            if forward {
                (start + offset) % count
            } else {
                (start + count - offset) % count
            }
        })
        .find(|index| !options[*index].disabled)
}

/// Scrolls to the option. The titles of the groups are rows too.
pub(crate) fn reveal(options: &[Choice], index: usize, scroll: &ScrollHandle) {
    let titles = (0..=index)
        .filter(|index| starts_group(options, *index))
        .count();
    scroll.scroll_to_item(index + titles);
}

fn starts_group(options: &[Choice], index: usize) -> bool {
    let group = &options[index].group;
    group.is_some() && (index == 0 || options[index - 1].group != *group)
}

pub(crate) fn option_list(
    list: OptionList,
    window: &mut Window,
    cx: &mut App,
) -> gpui::Stateful<gpui::Div> {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let row = || {
        div()
            .w_full()
            .px(length(metrics.space_3))
            .py(length(metrics.control_padding_block_md))
    };
    let count = list.options.len();
    let mut rows: Vec<AnyElement> = Vec::new();
    for (index, option) in list.options.iter().enumerate() {
        if starts_group(list.options, index) {
            let group = option.group.clone().unwrap_or_default();
            rows.push(
                div()
                    .id((list.id.clone(), format!("group-{group}")))
                    .role(Role::Label)
                    .aria_value(group.clone())
                    .px(length(metrics.space_3))
                    .py(length(metrics.space_1_5))
                    .text_size(length(metrics.font_xs.large))
                    .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .text_color(color(palette.text_muted))
                    .child(group)
                    .into_any_element(),
            );
        }
        let active = list.active == Some(index);
        let selected = list.selected.contains(&option.value);
        let disabled = option.disabled;
        let opacity = if disabled { 0.5 } else { 1. };
        let back = color(palette.surface_raised);
        let text = color(if selected {
            palette.accent
        } else if active {
            palette.text_strong
        } else {
            palette.text
        });
        let (highlight, choose) = (list.on_highlight.clone(), list.on_choose.clone());
        rows.push(
            row()
                .id(option_id(&list.id, &option.value))
                .test_support()
                .role(Role::ListBoxOption)
                .aria_label(option.label.clone())
                .aria_selected(selected)
                .aria_position_in_set(index)
                .aria_size_of_set(count)
                .when_some(option.description.clone(), |this, description| {
                    this.aria_description(description)
                })
                .when(active, |this| this.aria_active_descendant())
                .flex()
                .items_center()
                .gap(length(metrics.space_2))
                .min_h(length(metrics.row_height_md))
                .rounded(length(metrics.radius_md))
                .text_color(mix(back, text, opacity))
                .when(active, |this| this.bg(color(palette.accent_soft)))
                .when(selected, |this| {
                    this.font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                })
                .cursor(if disabled {
                    CursorStyle::OperationNotAllowed
                } else {
                    CursorStyle::PointingHand
                })
                .when(!disabled, |this| {
                    this.on_mouse_move(move |_, window, cx| {
                        if !active {
                            highlight(index, window, cx);
                        }
                    })
                    .on_click(move |_, window, cx| choose(index, window, cx))
                })
                .children(option.sign.clone())
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .flex_1()
                        .min_w_0()
                        .child(option.label.clone())
                        .when_some(option.description.clone(), |this, description| {
                            this.child(
                                div()
                                    .text_size(length(metrics.font_sm.large))
                                    .font_weight(gpui::FontWeight::NORMAL)
                                    .text_color(mix(back, color(palette.text_muted), opacity))
                                    .child(description),
                            )
                        }),
                )
                .when(list.multiple && selected, |this| {
                    this.child(Icon::new(icons::CHECK).size(metrics.icon_4))
                })
                .a11y_disabled(disabled)
                .into_any_element(),
        );
    }
    if rows.is_empty() {
        rows.push(
            row()
                .id("message")
                .role(Role::Label)
                .aria_value(list.message.clone())
                .text_color(color(palette.text_muted))
                .child(list.message)
                .into_any_element(),
        );
    }
    let content = div()
        .id((list.id.clone(), "options"))
        .flex()
        .flex_col()
        .max_h(length(MAX_HEIGHT - 2.))
        .p(length(metrics.space_1))
        .overflow_y_scroll()
        .track_scroll(&list.scroll)
        .children(rows);
    div()
        .id(list.id.clone())
        .role(Role::ListBox)
        .aria_label(list.label)
        .relative()
        .w(list.width)
        .border_1()
        .border_color(color(palette.border))
        .rounded(length(metrics.radius_lg))
        .bg(color(palette.surface_raised))
        .shadow(shadow(if theme.dark {
            SHADOW_MD_DARK
        } else {
            SHADOW_MD_LIGHT
        }))
        .text_size(length(metrics.font_md.large))
        .line_height(relative(metrics.line_height_normal))
        // The focus stays where it is.
        .on_any_mouse_down(|_, window, _| window.prevent_default())
        .child(content)
        .child(scrollbar(list.id, &list.scroll, &theme))
}
