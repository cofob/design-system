use std::{rc::Rc, time::Duration};

use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    SharedString, Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    Button, ButtonVariant, Icon,
    components::copy::{self, CopyHandler},
    icons,
    theme::{ROOT_FONT_SIZE, Size, Theme, color},
};

/// Copies a text to the clipboard.
#[derive(IntoElement)]
pub struct CopyButton {
    id: ElementId,
    value: SharedString,
    copy_label: SharedString,
    copied_label: SharedString,
    copied_message: SharedString,
    copy_reset_after: Duration,
    icon_only: bool,
    variant: ButtonVariant,
    size: Size,
    disabled: bool,
    on_copy_change: Option<CopyHandler>,
}

impl CopyButton {
    pub fn new(id: impl Into<ElementId>, value: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            value: value.into(),
            copy_label: "Copy".into(),
            copied_label: "Copied".into(),
            copied_message: "Copied to clipboard.".into(),
            copy_reset_after: copy::RESET_AFTER,
            icon_only: false,
            variant: ButtonVariant::Secondary,
            size: Size::default(),
            disabled: false,
            on_copy_change: None,
        }
    }

    pub fn copy_label(mut self, label: impl Into<SharedString>) -> Self {
        self.copy_label = label.into();
        self
    }

    pub fn copied_label(mut self, label: impl Into<SharedString>) -> Self {
        self.copied_label = label.into();
        self
    }

    /// The message for screen readers after a copy.
    pub fn copied_message(mut self, message: impl Into<SharedString>) -> Self {
        self.copied_message = message.into();
        self
    }

    pub fn copy_reset_after(mut self, time: Duration) -> Self {
        self.copy_reset_after = time;
        self
    }

    /// Hides the label. Screen readers still get it.
    pub fn icon_only(mut self, icon_only: bool) -> Self {
        self.icon_only = icon_only;
        self
    }

    /// The default is [`ButtonVariant::Secondary`].
    pub fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Calls the handler with `true` after a copy and with `false` after the reset.
    pub fn on_copy_change(
        mut self,
        handler: impl Fn(bool, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_copy_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for CopyButton {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let state = copy::state(&self.id, window, cx);
        let copied = state.read(cx).copied;
        let label = if copied {
            self.copied_label
        } else {
            self.copy_label
        };
        let icon = Icon::new(if copied { icons::CHECK } else { icons::COPY })
            .size(theme.control_font_size(self.size).0 * ROOT_FONT_SIZE);
        let mut button = Button::new(self.id.clone(), label)
            .variant(self.variant)
            .size(self.size)
            .disabled(self.disabled)
            .start_icon(icon);
        let light = matches!(
            self.variant,
            ButtonVariant::Secondary | ButtonVariant::Ghost
        );
        if copied && light {
            button.look.text = Some(color(palette.success));
            button.look.border = Some(color(palette.success_border));
        }
        if self.icon_only {
            let side = match self.size {
                Size::Sm => metrics.control_height_sm,
                Size::Md => metrics.control_height_md,
                Size::Lg => metrics.control_height_lg,
            };
            button.look.square = Some((side, metrics.radius_md));
        }
        let (value, reset_after, handler) =
            (self.value, self.copy_reset_after, self.on_copy_change);
        div()
            .id((self.id.clone(), "copy"))
            .flex()
            .flex_none()
            .child(button.on_click(move |_, window, cx| {
                copy::copy(&state, &value, reset_after, handler.clone(), window, cx)
            }))
            .when(copied, |this| {
                this.child(copy::announcement(self.id, self.copied_message))
            })
    }
}
