//! The label and the messages of all form controls.

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    MouseButton, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled, Window, accesskit::Live, div,
    prelude::FluentBuilder as _,
};

use crate::{
    scope::{self, scoped},
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// Where a field is, because this changes its layout.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub(crate) enum FieldPlace {
    #[default]
    Column,
    /// In a [`crate::Form`], where buttons are not wider than their text.
    Form,
    /// In a row with other fields.
    Row,
    /// The label is in a column of this width.
    Side(f32),
    /// The label is above the column and not at the field.
    NoLabel,
}

impl FieldPlace {
    /// The space before a control that has no label in the column of the labels.
    pub(crate) fn indent(self, theme: &Theme) -> f32 {
        match self {
            Self::Side(width) => width + theme.metrics.space_3,
            _ => 0.,
        }
    }
}

pub(crate) type LabelHandle = Box<dyn FnOnce(gpui::Div) -> AnyElement>;

/// Label and message for a control that has none of its own.
#[derive(IntoElement)]
pub struct Field {
    id: Option<ElementId>,
    label: Option<SharedString>,
    hint: Option<SharedString>,
    error: Option<SharedString>,
    required: bool,
    focus: Option<FocusHandle>,
    label_handle: Option<LabelHandle>,
    count: Option<Count>,
    /// The label is at the first line of a tall control, with this space above it.
    tall: Option<f32>,
    children: Vec<AnyElement>,
}

impl Field {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self::with_label(Some(label.into()))
    }

    pub(crate) fn with_label(label: Option<SharedString>) -> Self {
        Self {
            id: None,
            label,
            hint: None,
            error: None,
            required: false,
            focus: None,
            label_handle: None,
            count: None,
            tall: None,
            children: Vec::new(),
        }
    }

    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    /// Shows this text in place of the hint and marks the control as invalid.
    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    pub fn required(mut self, required: bool) -> Self {
        self.required = required;
        self
    }

    /// The control that gets the focus after a click on the label.
    pub fn focus_handle(mut self, focus: &FocusHandle) -> Self {
        self.focus = Some(focus.clone());
        self
    }

    /// The scope of the messages. The default is the control or the label.
    pub(crate) fn id(mut self, id: ElementId) -> Self {
        self.id = Some(id);
        self
    }

    pub(crate) fn count(mut self, count: Option<Count>) -> Self {
        self.count = count;
        self
    }

    /// Adds behavior to the label. Then a click on it does not move the focus.
    pub(crate) fn label_handle(mut self, handle: Option<LabelHandle>) -> Self {
        self.label_handle = handle;
        self
    }

    /// The control has several lines of text.
    pub(crate) fn tall(mut self, theme: &Theme) -> Self {
        self.tall = Some(theme.metrics.space_2 + 1.);
        self
    }

    /// The control is a group of controls.
    pub(crate) fn group(mut self) -> Self {
        self.tall = Some(0.);
        self
    }
}

impl gpui::ParentElement for Field {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Field {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let place = match scope::values().field {
            FieldPlace::Side(_) if self.label.is_none() => FieldPlace::Column,
            place => place,
        };
        let id = self
            .id
            .or(self.focus.as_ref().map(ElementId::from))
            .or(self.label.clone().map(ElementId::from))
            .unwrap_or_else(|| "field".into());
        let label = self
            .label
            .filter(|_| place != FieldPlace::NoLabel)
            .map(|label| {
                let label = field_label(label, self.required, &theme);
                match (self.label_handle, self.focus) {
                    (Some(handle), _) => div().flex().child(handle(label)).into_any_element(),
                    (None, Some(focus)) => label
                        .on_mouse_down(MouseButton::Left, move |_, window, cx| {
                            window.prevent_default();
                            focus.focus(window, cx);
                        })
                        .into_any_element(),
                    (None, None) => label.into_any_element(),
                }
            });
        let invalid = self.error.is_some();
        let control = scoped(
            div()
                .flex()
                .flex_col()
                .flex_1()
                .min_w_0()
                .gap(length(metrics.space_1_5))
                .children(self.children),
            move |values| {
                values.field = FieldPlace::Column;
                values.invalid |= invalid;
            },
        );
        let message = FieldMessage::new(&id, self.error, self.hint, &theme);
        let messages = (message.is_some() || self.count.is_some()).then(|| {
            div()
                .flex()
                .justify_between()
                .pl(length(place.indent(&theme)))
                .child(div().min_w_0().children(message))
                .children(self.count.map(|count| {
                    div()
                        .id((id, "count"))
                        .role(Role::Label)
                        .aria_value(match count.label {
                            Some(label) => format!("{label}: {}", count.text).into(),
                            None => count.text.clone(),
                        })
                        .flex_none()
                        .ml(length(metrics.space_2))
                        .text_size(length(metrics.font_sm.large))
                        .text_color(color(theme.palette.text_muted))
                        .child(count.text)
                }))
        });

        div()
            .flex()
            .flex_col()
            .map(|this| match place {
                FieldPlace::Row => this.flex_1().min_w_0(),
                _ => this.w_full(),
            })
            .gap(length(metrics.space_1_5))
            .text_size(length(metrics.font_md.large))
            .line_height(gpui::relative(metrics.line_height_normal))
            .map(|this| match place {
                FieldPlace::Side(width) => this.child(
                    div()
                        .flex()
                        .map(|this| {
                            if self.tall.is_some() {
                                this.items_start()
                            } else {
                                this.items_center()
                            }
                        })
                        .gap(length(metrics.space_3))
                        .child(
                            div()
                                .flex_none()
                                .w(length(width))
                                .pt(length(self.tall.unwrap_or(0.)))
                                .children(label),
                        )
                        .child(control),
                ),
                _ => this.children(label).child(control),
            })
            .children(messages)
    }
}

/// The number of characters in a field.
pub(crate) struct Count {
    pub(crate) text: SharedString,
    pub(crate) label: Option<SharedString>,
}

/// What all controls with a label have.
#[derive(Default)]
pub(crate) struct FieldProps {
    pub(crate) label: Option<SharedString>,
    pub(crate) accessibility_label: Option<SharedString>,
    pub(crate) hint: Option<SharedString>,
    pub(crate) error: Option<SharedString>,
    pub(crate) size: Size,
    pub(crate) required: bool,
    pub(crate) disabled: bool,
}

impl FieldProps {
    /// The accessible name without the state.
    pub(crate) fn plain_name(&self) -> SharedString {
        let name = self.accessibility_label.as_ref().or(self.label.as_ref());
        name.cloned().unwrap_or_default()
    }

    /// The accessible name of a text input. gpui cannot mark a text input as required or invalid, so the name says it.
    pub(crate) fn text_input_name(&self) -> SharedString {
        let mut name = self.plain_name().to_string();
        if self.required {
            name.push_str(", required");
        }
        if let Some(error) = &self.error {
            name.push_str(", ");
            name.push_str(error);
        }
        name.into()
    }

    /// Whether the control or the [`crate::Fieldset`] around it is disabled.
    pub(crate) fn is_disabled(&self) -> bool {
        self.disabled || scope::values().disabled
    }

    pub(crate) fn is_invalid(&self) -> bool {
        self.error.is_some() || scope::values().invalid
    }

    pub(crate) fn field(self, focus: Option<&FocusHandle>) -> Field {
        Field {
            id: focus.map(ElementId::from),
            hint: self.hint,
            error: self.error,
            required: self.required,
            focus: focus.filter(|_| !self.disabled).cloned(),
            ..Field::with_label(self.label)
        }
    }
}

/// The methods for `FieldProps` in the field `props`.
macro_rules! field_props {
    ($name:ident) => {
        impl $name {
            pub fn label(mut self, label: impl Into<gpui::SharedString>) -> Self {
                self.props.label = Some(label.into());
                self
            }

            /// The name for screen readers. The default is the label.
            pub fn accessibility_label(mut self, label: impl Into<gpui::SharedString>) -> Self {
                self.props.accessibility_label = Some(label.into());
                self
            }

            pub fn hint(mut self, hint: impl Into<gpui::SharedString>) -> Self {
                self.props.hint = Some(hint.into());
                self
            }

            /// Shows this text in place of the hint and marks the field as invalid.
            pub fn error(mut self, error: Option<impl Into<gpui::SharedString>>) -> Self {
                self.props.error = error.map(Into::into);
                self
            }

            pub fn size(mut self, size: $crate::theme::Size) -> Self {
                self.props.size = size;
                self
            }

            pub fn required(mut self, required: bool) -> Self {
                self.props.required = required;
                self
            }

            pub fn disabled(mut self, disabled: bool) -> Self {
                self.props.disabled = disabled;
                self
            }
        }
    };
}
pub(crate) use field_props;

/// The box around the value of a control.
pub(crate) fn control_box<E: Styled>(
    element: E,
    size: Size,
    invalid: bool,
    disabled: bool,
    theme: &Theme,
) -> E {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let element = element
        .flex()
        .items_center()
        .w_full()
        .min_h(theme.control_height(size))
        .border_1()
        .border_color(color(if invalid {
            palette.danger
        } else {
            palette.border_strong
        }))
        .rounded(length(metrics.radius_md))
        .bg(color(if disabled {
            palette.surface_muted
        } else {
            palette.surface_raised
        }))
        .text_color(color(palette.text))
        .text_size(theme.control_font_size(size));
    if disabled {
        element
            .opacity(0.7)
            .cursor(CursorStyle::OperationNotAllowed)
    } else {
        element
    }
}

pub(crate) fn control_padding(size: Size, theme: &Theme) -> f32 {
    match size {
        Size::Sm => theme.metrics.control_padding_block_sm,
        Size::Md => theme.metrics.control_padding_block_md,
        Size::Lg => theme.metrics.control_padding_block_lg,
    }
}

/// The visible label. The control has the same text as its accessible name.
pub(crate) fn field_label(text: SharedString, required: bool, theme: &Theme) -> gpui::Div {
    let space = length(theme.metrics.font_md.large * 0.25);
    div()
        .flex()
        .min_w_0()
        .text_color(color(theme.palette.text_strong))
        .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
        .child(div().min_w_0().child(text))
        .when(required, |this| this.child(div().ml(space).child("*")))
}

/// The error of a control, or its hint when there is no error.
#[derive(IntoElement)]
pub(crate) struct FieldMessage {
    id: ElementId,
    text: SharedString,
    error: bool,
    theme: Theme,
}

impl FieldMessage {
    /// `id` is the id of the control. A form has many messages, and each needs an id of its own.
    pub(crate) fn new(
        id: &ElementId,
        error: Option<SharedString>,
        hint: Option<SharedString>,
        theme: &Theme,
    ) -> Option<Self> {
        let is_error = error.is_some();
        Some(Self {
            id: (id.clone(), if is_error { "error" } else { "hint" }).into(),
            text: error.or(hint)?,
            error: is_error,
            theme: *theme,
        })
    }
}

impl RenderOnce for FieldMessage {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let palette = self.theme.palette;
        div()
            .id(self.id)
            .min_w_0()
            .when(!self.error, |this| {
                this.role(Role::Label).aria_value(self.text.clone())
            })
            .when(self.error, |this| {
                this.role(Role::Alert)
                    .aria_label(self.text.clone())
                    .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
            })
            .text_size(length(self.theme.metrics.font_sm.large))
            .text_color(color(if self.error {
                palette.danger
            } else {
                palette.text_muted
            }))
            .child(self.text)
    }
}
