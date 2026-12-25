use std::rc::Rc;

use gpui::{
    App, CursorStyle, ElementId, FocusHandle, InteractiveElement as _, IntoElement, KeyDownEvent,
    ParentElement as _, RenderOnce, SharedString, StatefulInteractiveElement as _, Styled as _,
    Window, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    components::{
        checkbox_group::ValuesHandler,
        icon_button::IconButtonSize,
        radio_group::option_id,
        tooltip::{Side, TooltipText, tooltip},
        value::{toggled, value},
    },
    focus_ring::{focus_ring, focus_visible},
    icon::Icon,
    scope,
    theme::{Theme, color, length, mix},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A button in a [`ToggleGroup`]. A pair of a value and a label is an item too.
pub struct ToggleGroupItem {
    value: SharedString,
    label: SharedString,
    icon: Option<Icon>,
    shortcut: Option<SharedString>,
    disabled: bool,
}

impl ToggleGroupItem {
    pub fn new(value: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            value: value.into(),
            label: label.into(),
            icon: None,
            shortcut: None,
            disabled: false,
        }
    }

    pub fn icon(mut self, icon: Icon) -> Self {
        self.icon = Some(icon);
        self
    }

    /// Text of the shortcut in the tooltip, such as `mod+d`. Bind the key in the application.
    pub fn shortcut(mut self, shortcut: impl Into<SharedString>) -> Self {
        self.shortcut = Some(shortcut.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

impl<V: Into<SharedString>, L: Into<SharedString>> From<(V, L)> for ToggleGroupItem {
    fn from((value, label): (V, L)) -> Self {
        Self::new(value, label)
    }
}

/// Buttons that stay pressed. The arrow keys move between them.
#[derive(IntoElement)]
pub struct ToggleGroup {
    id: ElementId,
    label: SharedString,
    items: Vec<ToggleGroupItem>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    multiple: bool,
    icon_only: bool,
    tooltip: Option<Side>,
    size: IconButtonSize,
    disabled: bool,
    on_value_change: Option<ValuesHandler>,
}

impl ToggleGroup {
    /// The label is the name of the group for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: Vec::new(),
            value: None,
            default_value: Vec::new(),
            multiple: false,
            icon_only: false,
            tooltip: None,
            size: IconButtonSize::default(),
            disabled: false,
            on_value_change: None,
        }
    }

    pub fn items<T: Into<ToggleGroupItem>>(mut self, items: impl IntoIterator<Item = T>) -> Self {
        self.items = items.into_iter().map(Into::into).collect();
        self
    }

    /// Sets the pressed buttons from outside. Update them in [`ToggleGroup::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first pressed buttons, when the group keeps them.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Allows several pressed buttons.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
        self
    }

    /// Shows only the icons. The labels are in the tooltips.
    pub fn icon_only(mut self, icon_only: bool) -> Self {
        self.icon_only = icon_only;
        self
    }

    /// Shows the labels in tooltips at this side.
    pub fn tooltip(mut self, side: Side) -> Self {
        self.tooltip = Some(side);
        self
    }

    pub fn size(mut self, size: IconButtonSize) -> Self {
        self.size = size;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for ToggleGroup {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let group_disabled = self.disabled || scope::values().disabled;
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let current = Rc::new(current);
        let (side, font_size, icon_size, radius) = match self.size {
            IconButtonSize::Xs => (
                metrics.control_height_xs,
                metrics.font_xs,
                metrics.icon_3_5,
                metrics.radius_sm,
            ),
            IconButtonSize::Sm => (
                metrics.control_height_sm,
                metrics.font_sm,
                metrics.icon_4_5,
                metrics.radius_md,
            ),
            IconButtonSize::Md => (
                metrics.control_height_md,
                metrics.font_md,
                metrics.icon_4_5,
                metrics.radius_md,
            ),
            IconButtonSize::Lg => (
                metrics.control_height_lg,
                metrics.font_lg,
                metrics.icon_4_5,
                metrics.radius_md,
            ),
        };
        let extra_small = self.size == IconButtonSize::Xs;

        let handles: Vec<FocusHandle> = self
            .items
            .iter()
            .map(|item| {
                let id = option_id(&self.id, &item.value);
                crate::components::radio::radio_focus(&id, window, cx)
            })
            .collect();
        let enabled: Vec<usize> = (0..self.items.len())
            .filter(|index| !group_disabled && !self.items[*index].disabled)
            .collect();
        // Tab stops at one button: the one with the focus, the pressed one, or the first one.
        let stop = enabled
            .iter()
            .find(|index| handles[**index].is_focused(window))
            .or_else(|| {
                enabled
                    .iter()
                    .find(|index| current.contains(&self.items[**index].value))
            })
            .or(enabled.first())
            .copied();

        let buttons: Vec<_> = self
            .items
            .into_iter()
            .enumerate()
            .map(|(index, item)| {
                let id = option_id(&self.id, &item.value);
                let focus = &handles[index];
                let pressed = current.contains(&item.value);
                let disabled = group_disabled || item.disabled;
                let opacity = if disabled { 0.55 } else { 1. };
                let (back, text, border) = if pressed {
                    (palette.accent_soft, palette.accent, palette.accent)
                } else {
                    (palette.surface_raised, palette.text, palette.border)
                };
                let hover = color(palette.surface_muted);
                let ring = focus_visible(focus, window);
                let button = base::Toggle::new(id.clone())
                    .track_focus(focus)
                    .tab_stop(stop == Some(index))
                    .accessibility_label(item.label.clone())
                    .pressed(pressed)
                    .disabled(disabled)
                    .on_change({
                        let (set, on_value_change) = (set.clone(), self.on_value_change.clone());
                        let (current, value) = (current.clone(), item.value);
                        let multiple = self.multiple;
                        move |_, _, window, cx| {
                            let values = match (multiple, pressed) {
                                (true, _) => toggled(&current, &value),
                                (false, true) => Vec::new(),
                                (false, false) => vec![value.clone()],
                            };
                            set(values.clone(), cx);
                            if let Some(on_value_change) = &on_value_change {
                                on_value_change(&values, window, cx);
                            }
                        }
                    })
                    .flex()
                    .items_center()
                    .justify_center()
                    .min_w(length(side))
                    .min_h(length(side))
                    .gap(length(metrics.space_2))
                    .when(!self.icon_only, |this| {
                        this.px(length(if extra_small {
                            metrics.space_2
                        } else {
                            metrics.space_3
                        }))
                        .when(!extra_small, |this| this.py(length(metrics.space_1)))
                    })
                    .border_1()
                    .border_color(color(border).opacity(opacity))
                    .rounded(length(radius))
                    .bg(color(back).opacity(opacity))
                    .text_color(mix(color(palette.canvas), color(text), opacity))
                    .text_size(length(font_size.large))
                    .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .line_height(relative(metrics.line_height_tight))
                    .cursor(if disabled {
                        CursorStyle::OperationNotAllowed
                    } else {
                        CursorStyle::PointingHand
                    })
                    .when(!disabled && !pressed, |this| {
                        this.hover(|style| style.bg(hover))
                    })
                    .children(item.icon.map(|icon| icon.size(icon_size)))
                    .when(!self.icon_only, |this| this.child(item.label.clone()));
                let button = focus_ring(button, ring, length(radius), &theme);
                let side = self.tooltip.or(self.icon_only.then_some(Side::Top));
                match side.filter(|_| !disabled) {
                    Some(side) => tooltip(
                        &id,
                        button,
                        TooltipText {
                            text: item.label,
                            shortcut: item.shortcut,
                            side,
                            delay: None,
                        },
                        ring,
                        window,
                        cx,
                    ),
                    None => div().child(button).into_any_element(),
                }
            })
            .collect();
        base::ToggleGroup::new(self.id)
            .aria_label(self.label)
            .on_key_down(move |event: &KeyDownEvent, window, cx| {
                if event.keystroke.modifiers.modified() {
                    return;
                }
                let Some(place) = enabled
                    .iter()
                    .position(|index| handles[*index].is_focused(window))
                else {
                    return;
                };
                let count = enabled.len();
                let next = match event.keystroke.key.as_str() {
                    "right" => (place + 1) % count,
                    "left" => (place + count - 1) % count,
                    "home" => 0,
                    "end" => count - 1,
                    _ => return,
                };
                cx.stop_propagation();
                handles[enabled[next]].focus(window, cx);
            })
            .flex()
            .flex_wrap()
            .max_w_full()
            .gap(length(metrics.space_1))
            .children(buttons)
    }
}
