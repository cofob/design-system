//! What a checkbox, a radio button, and a switch share, and the options of their groups.

use gpui::{
    AnyElement, App, CursorStyle, Div, ElementId, Hsla, InteractiveElement as _, IntoElement,
    ParentElement, SharedString, Styled, Window, div, prelude::FluentBuilder as _, relative,
};

use crate::{
    components::{
        field::{FieldMessage, FieldPlace},
        swatch::Swatch,
        text_flow::{TextPart, flow},
    },
    focus_ring::FocusRing,
    scope,
    theme::{ROOT_FONT_SIZE, Size, Theme, color, length, mix},
};

/// An option of a [`crate::RadioGroup`], a [`crate::CheckboxGroup`], a [`crate::Select`], a [`crate::Combobox`], or a
/// [`crate::SegmentedControl`]. A pair of a value and a label is an option too.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Choice {
    pub(crate) value: SharedString,
    pub(crate) label: SharedString,
    /// A sign before the label.
    pub(crate) sign: Option<SharedString>,
    colors: Vec<Hsla>,
    pub(crate) description: Option<SharedString>,
    pub(crate) group: Option<SharedString>,
    pub(crate) disabled: bool,
}

impl Choice {
    pub fn new(value: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            value: value.into(),
            label: label.into(),
            sign: None,
            colors: Vec::new(),
            description: None,
            group: None,
            disabled: false,
        }
    }

    /// A segmented control does not show it.
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Samples of colors before the label, in a radio group or a checkbox group.
    pub fn colors<C: Into<Hsla>>(mut self, colors: impl IntoIterator<Item = C>) -> Self {
        self.colors = colors.into_iter().map(Into::into).collect();
        self
    }

    /// The label with its samples.
    pub(crate) fn text(&self) -> TextPart {
        if self.colors.is_empty() {
            self.label.clone().into()
        } else {
            Swatch::new(self.colors.iter().copied(), self.label.clone()).into()
        }
    }

    /// The title above this option and the next ones with the same title, in a select or a combobox.
    pub fn group(mut self, group: impl Into<SharedString>) -> Self {
        self.group = Some(group.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn value(&self) -> &SharedString {
        &self.value
    }

    pub fn label(&self) -> &SharedString {
        &self.label
    }
}

impl<V: Into<SharedString>, L: Into<SharedString>> From<(V, L)> for Choice {
    fn from((value, label): (V, L)) -> Self {
        Self::new(value, label)
    }
}

/// How much larger or smaller than the medium mark the mark is.
pub(crate) fn mark_scale(size: Size) -> f32 {
    match size {
        Size::Sm => 0.875,
        Size::Md => 1.,
        Size::Lg => 1.25,
    }
}

/// The opacity of a control that cannot change.
pub(crate) fn choice_opacity(disabled: bool) -> f32 {
    if disabled { 0.52 } else { 1. }
}

/// The mark, the label, and the description of a choice.
pub(crate) struct ChoiceRow {
    pub(crate) mark: FocusRing,
    pub(crate) mark_height: f32,
    pub(crate) label: Vec<TextPart>,
    pub(crate) description: Option<SharedString>,
    pub(crate) size: Size,
    pub(crate) disabled: bool,
}

impl ChoiceRow {
    pub(crate) fn fill<E: Styled + ParentElement>(self, control: E, theme: &Theme) -> E {
        let (palette, metrics) = (theme.palette, theme.metrics);
        let font_size = theme.control_font_size(self.size);
        let line = font_size.0 * ROOT_FONT_SIZE * metrics.line_height_normal;
        let (canvas, opacity) = (color(palette.canvas), choice_opacity(self.disabled));
        // The mark is in the middle of the first line of the label.
        let mark = div()
            .flex_none()
            .mt(length((line - self.mark_height) / 2.))
            .child(self.mark);
        let text = (!self.label.is_empty())
            .then(|| flow(div().min_w_0(), self.label, false).into_any_element());
        control
            .flex()
            .min_w_0()
            .items_start()
            .gap(length(metrics.space_2))
            .py(length(((metrics.target_size - line) / 2.).max(0.)))
            .text_size(font_size)
            .line_height(relative(metrics.line_height_normal))
            .cursor(if self.disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .text_color(mix(canvas, color(palette.text), opacity))
            .child(mark)
            .children(text.map(|text| {
                div().flex().flex_col().min_w_0().child(text).when_some(
                    self.description,
                    |this, description| {
                        this.child(
                            div()
                                .text_size(length(metrics.font_sm.large))
                                .text_color(mix(canvas, color(palette.text_muted), opacity))
                                .child(description),
                        )
                    },
                )
            }))
    }
}

/// The place of a choice in its parent, and its error below it.
pub(crate) fn choice_field(
    id: ElementId,
    control: impl IntoElement,
    error: Option<SharedString>,
    theme: &Theme,
) -> AnyElement {
    let place = scope::values().field;
    let message = FieldMessage::new(&id, error, None, theme);
    div()
        .id((id, "field"))
        .flex()
        .flex_col()
        .items_start()
        .min_w_0()
        .gap(length(theme.metrics.space_1))
        .pl(length(place.indent(theme)))
        .when(place == FieldPlace::Row, |this| {
            this.mr(length(theme.metrics.space_2))
        })
        .child(control)
        .children(message)
        .into_any_element()
}

/// The options of a group below each other or in rows, with the space of the web.
pub(crate) fn choice_options(
    horizontal: bool,
    children: Vec<AnyElement>,
    window: &mut Window,
    cx: &mut App,
) -> Div {
    let metrics = Theme::current(window, cx).metrics;
    let line = metrics.font_md.large * metrics.line_height_normal;
    let options = div().flex();
    if horizontal {
        options
            .flex_wrap()
            .items_start()
            .gap_x(length(metrics.space_5))
            .gap_y(length(metrics.space_3))
    } else {
        options.flex_col().gap(length(options_gap(metrics, line)))
    }
    .children(children)
}

pub(crate) fn options_gap(metrics: &crate::tokens::Metrics, line: f32) -> f32 {
    (metrics.space_2 - (metrics.target_size - line).max(0.)).max(0.)
}
