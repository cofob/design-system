use gpui::{
    App, Axis, CursorStyle, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px, relative, transparent_black,
};
use gpui_kit::base;

use crate::{
    components::{
        choice::Choice,
        field::Field,
        radio::radio_focus,
        radio_group::{ValueHandler, option_id},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    scope,
    theme::{Size, Theme, color, length, mix, shadow},
    tokens::{FONT_WEIGHT_SEMIBOLD, SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

/// Selects one of a few short options, for example a view.
#[derive(IntoElement)]
pub struct SegmentedControl {
    id: ElementId,
    label: SharedString,
    label_hidden: bool,
    options: Vec<Choice>,
    value: Option<SharedString>,
    default_value: SharedString,
    size: Size,
    full_width: bool,
    disabled: bool,
    on_value_change: Option<ValueHandler>,
}

impl SegmentedControl {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            label_hidden: false,
            options: Vec::new(),
            value: None,
            default_value: SharedString::default(),
            size: Size::default(),
            full_width: false,
            disabled: false,
            on_value_change: None,
        }
    }

    /// Hides the label on the screen, but not for screen readers.
    pub fn label_hidden(mut self, hidden: bool) -> Self {
        self.label_hidden = hidden;
        self
    }

    pub fn options<T: Into<Choice>>(mut self, options: impl IntoIterator<Item = T>) -> Self {
        self.options = options.into_iter().map(Into::into).collect();
        self
    }

    /// Sets the value from outside. Update it in [`SegmentedControl::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first value, when the control keeps it.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = value.into();
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn full_width(mut self, full_width: bool) -> Self {
        self.full_width = full_width;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(std::rc::Rc::new(handler));
        self
    }
}

impl RenderOnce for SegmentedControl {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let group_disabled = self.disabled || scope::values().disabled;
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let (height, padding) = match self.size {
            Size::Sm => (metrics.control_height_sm, metrics.space_3),
            Size::Md => (metrics.control_height_md, metrics.space_4),
            Size::Lg => (metrics.control_height_lg, metrics.space_5),
        };
        let full_width = self.full_width;
        let options: Vec<_> = self
            .options
            .into_iter()
            .map(|option| {
                let (set, on_value_change) = (set.clone(), self.on_value_change.clone());
                let id = option_id(&self.id, &option.value);
                let focus = radio_focus(&id, window, cx);
                let checked = option.value == current;
                let disabled = group_disabled || option.disabled;
                let opacity = if disabled { 0.52 } else { 1. };
                let back = color(palette.surface_muted);
                let accent = color(palette.accent);
                let text = if checked {
                    accent
                } else {
                    color(palette.text_muted)
                };
                let hover = color(palette.text_strong);
                let value = option.value.clone();
                let radio = base::Radio::new(id)
                    .track_focus(&focus)
                    .accessibility_label(option.label.clone())
                    .checked(checked)
                    .disabled(disabled)
                    .on_change(move |_, _, window, cx| {
                        set(value.clone(), cx);
                        if let Some(on_value_change) = &on_value_change {
                            on_value_change(&value, window, cx);
                        }
                    })
                    .flex()
                    .items_center()
                    .justify_center()
                    .min_h(length(height - 2. * metrics.space_0_5 - 2.))
                    .px(length(padding))
                    .py(length(metrics.control_padding_block_sm))
                    .border_1()
                    .border_color(transparent_black())
                    .rounded(length(metrics.radius_sm))
                    .text_size(theme.control_font_size(self.size))
                    .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .line_height(relative(metrics.line_height_tight))
                    .text_color(mix(back, text, opacity))
                    .cursor(if disabled {
                        CursorStyle::OperationNotAllowed
                    } else {
                        CursorStyle::PointingHand
                    })
                    .when(!disabled && !checked, |this| {
                        this.hover(|style| style.text_color(hover))
                    })
                    .when(checked, |this| {
                        this.border_color(accent.opacity(opacity))
                            .bg(color(palette.surface_raised).opacity(opacity))
                            .when(!disabled, |this| {
                                this.shadow(shadow(if theme.dark {
                                    SHADOW_XS_DARK
                                } else {
                                    SHADOW_XS_LIGHT
                                }))
                            })
                    })
                    .child(option.label);
                let ring = focus_ring(
                    radio,
                    focus_visible(&focus, window),
                    length(metrics.radius_sm),
                    &theme,
                );
                div()
                    .when(full_width, |this| {
                        this.flex_1().flex_basis(px(0.)).flex().flex_col()
                    })
                    .child(ring)
            })
            .collect();
        let group = base::RadioGroup::new(self.id)
            .axis(Axis::Horizontal)
            .aria_label(self.label.clone())
            .flex()
            .flex_wrap()
            .max_w_full()
            .gap(length(metrics.space_0_5))
            .p(length(metrics.space_0_5))
            .border_1()
            .border_color(color(palette.border))
            .rounded(length(metrics.radius_md))
            .bg(color(palette.surface_muted))
            .children(options);
        let group = if full_width {
            group.w_full().into_any_element()
        } else {
            div().flex().child(group).into_any_element()
        };
        if self.label_hidden {
            return group;
        }
        Field::new(self.label).child(group).into_any_element()
    }
}
