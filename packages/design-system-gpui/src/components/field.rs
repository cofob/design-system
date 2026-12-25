//! The label and the messages that all form controls share.

use gpui::{
    App, Div, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, accesskit::Live, div,
    prelude::FluentBuilder as _,
};

use crate::{
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The visible label. The control has the same text as its accessible name.
pub(crate) fn field_label(text: SharedString, required: bool, theme: &Theme) -> Div {
    let space = length(theme.metrics.font_md.large * 0.25);
    div()
        .flex()
        .text_color(color(theme.palette.text_strong))
        .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
        .child(text)
        .when(required, |this| this.child(div().ml(space).child("*")))
}

/// The name of a control for screen readers. gpui cannot mark a control as required or invalid, so the name says it.
pub(crate) fn accessible_name(
    label: Option<SharedString>,
    required: bool,
    error: Option<&SharedString>,
) -> Option<SharedString> {
    let mut name = label?.to_string();
    if required {
        name.push_str(", required");
    }
    if let Some(error) = error {
        name.push_str(", ");
        name.push_str(error);
    }
    Some(name.into())
}

/// The error of a control, or its hint when there is no error.
#[derive(IntoElement)]
pub(crate) struct FieldMessage {
    text: SharedString,
    error: bool,
    theme: Theme,
}

impl FieldMessage {
    pub(crate) fn new(
        error: Option<SharedString>,
        hint: Option<SharedString>,
        theme: &Theme,
    ) -> Option<Self> {
        let is_error = error.is_some();
        Some(Self {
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
            .id("message")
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
