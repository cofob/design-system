//! Values in a field, each with a remove button.

use gpui::{
    AnyElement, App, CursorStyle, ElementId, EntityId, FocusHandle, InteractiveElement as _,
    IntoElement, ParentElement as _, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, relative,
};

use crate::{
    components::remove_button::remove_button,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

pub(crate) struct Chip {
    pub(crate) label: SharedString,
    /// The name of the remove button.
    pub(crate) remove_label: SharedString,
}

/// The chips of one field. `on_remove` gets the index.
pub(crate) fn chips(
    owner: EntityId,
    items: Vec<Chip>,
    input: &FocusHandle,
    disabled: bool,
    on_remove: impl Fn(usize, &mut Window, &mut App) + Clone + 'static,
    window: &mut Window,
    cx: &mut App,
) -> Vec<AnyElement> {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let handles: Vec<FocusHandle> = items
        .iter()
        .map(|chip| {
            window
                .use_keyed_state(chip_id(owner, "focus", &chip.label), cx, |_, cx| {
                    cx.focus_handle()
                })
                .read(cx)
                .clone()
        })
        .collect();
    items
        .into_iter()
        .enumerate()
        .map(|(index, chip)| {
            let focus = &handles[index];
            let next = handles
                .get(index + 1)
                .or(index.checked_sub(1).and_then(|index| handles.get(index)))
                .unwrap_or(input)
                .clone();
            let on_remove = on_remove.clone();
            let text = color(palette.text_muted);
            let remove = remove_button(
                chip_id(owner, "remove", &chip.label),
                chip.remove_label,
                focus,
                disabled,
                text,
                move |window, cx| {
                    next.focus(window, cx);
                    on_remove(index, window, cx);
                },
                window,
                cx,
            );
            div()
                .flex()
                .items_center()
                .max_w_full()
                .gap(length(metrics.space_1))
                .px(length(metrics.space_2))
                .py(length(metrics.control_padding_block_sm - 1.))
                .border_1()
                .border_color(color(palette.border))
                .rounded_full()
                .bg(color(if disabled {
                    palette.surface_raised
                } else {
                    palette.surface_muted
                }))
                .text_color(text)
                .text_size(length(metrics.font_sm.large))
                .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                .line_height(relative(1.25))
                .cursor(CursorStyle::Arrow)
                .child(
                    div()
                        .id(chip_id(owner, "label", &chip.label))
                        .role(Role::Label)
                        .aria_value(chip.label.clone())
                        .min_w_0()
                        .child(chip.label),
                )
                .child(remove)
                .into_any_element()
        })
        .collect()
}

fn chip_id(owner: EntityId, part: &str, label: &SharedString) -> ElementId {
    ElementId::Name(format!("chip-{owner}-{part}-{label}").into())
}

/// The space between the rows of chips.
pub(crate) fn row_gap(theme: &Theme) -> gpui::Rems {
    length((theme.metrics.target_size - 18.).max(theme.metrics.space_1))
}
