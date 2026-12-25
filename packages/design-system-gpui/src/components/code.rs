use std::{rc::Rc, time::Duration};

use gpui::{
    AnyElement, App, CursorStyle, ElementId, Font, InteractiveElement as _, IntoElement,
    ParentElement as _, Pixels, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    Icon,
    components::{
        copy::{self, CopyHandler},
        selectable::run_text,
        text_flow::TextPart,
    },
    focus_ring::{focus_ring, focus_visible},
    icons, scope,
    theme::{ROOT_FONT_SIZE, Theme, color, length, mix},
};

const LINE_HEIGHT: f32 = 1.2;

/// How a person copies a [`Code`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CodeCopyMode {
    /// A click on the code.
    Click,
    /// A button after the code.
    Button,
    /// A button that shows when the pointer is over the code.
    Hover,
}

/// Code in a text.
#[derive(IntoElement)]
pub struct Code {
    text: SharedString,
    copyable: Option<(ElementId, CodeCopyMode)>,
    copy_value: Option<SharedString>,
    copy_label: SharedString,
    copied_label: SharedString,
    copy_reset_after: Duration,
    on_copy_change: Option<CopyHandler>,
}

impl Code {
    pub fn new(text: impl Into<SharedString>) -> Self {
        Self {
            text: text.into(),
            copyable: None,
            copy_value: None,
            copy_label: "Copy".into(),
            copied_label: "Copied".into(),
            copy_reset_after: copy::RESET_AFTER,
            on_copy_change: None,
        }
    }

    pub fn copyable(mut self, id: impl Into<ElementId>, mode: CodeCopyMode) -> Self {
        self.copyable = Some((id.into(), mode));
        self
    }

    /// The text to copy when it differs from the visible text.
    pub fn copy_value(mut self, value: impl Into<SharedString>) -> Self {
        self.copy_value = Some(value.into());
        self
    }

    /// The name of the button for screen readers. The code follows it.
    pub fn copy_label(mut self, label: impl Into<SharedString>) -> Self {
        self.copy_label = label.into();
        self
    }

    pub fn copied_label(mut self, label: impl Into<SharedString>) -> Self {
        self.copied_label = label.into();
        self
    }

    pub fn copy_reset_after(mut self, time: Duration) -> Self {
        self.copy_reset_after = time;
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

impl From<Code> for TextPart {
    fn from(code: Code) -> Self {
        Self::element(code.text.clone(), code)
    }
}

impl RenderOnce for Code {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let font_size = window.text_style().font_size.to_pixels(window.rem_size());
        let font = base::Theme::global(cx).tokens.typography.mono.clone();
        let (code_size, padding) = (font_size * 0.9, length(metrics.space_0_5));
        // The line puts the bottoms of its parts next to each other, so the code moves to the baseline.
        let lift = if scope::values().inline {
            let style = window.text_style();
            let line = style
                .line_height
                .to_pixels(style.font_size, window.rem_size());
            let below = |font: &Font, size: Pixels, line: Pixels| {
                let text = window.text_system();
                let font = text.resolve_font(font);
                let descent = text.descent(font, size).abs();
                (line - text.ascent(font, size) - descent) / 2. + descent
            };
            below(&style.font(), font_size, line)
                - below(
                    &gpui::font(font.clone()),
                    code_size,
                    code_size * LINE_HEIGHT,
                )
                - padding.to_pixels(window.rem_size())
        } else {
            px(0.)
        };
        let surface = color(palette.surface_muted);
        let radius = length(metrics.radius_xs);
        let code = |id: Option<ElementId>| {
            div()
                .id(id.unwrap_or_else(|| "code".into()))
                .relative()
                .bottom(lift)
                .not_italic()
                .min_w_0()
                .font_family(font)
                .text_size(code_size)
                .px(length(metrics.space_1))
                .py(padding)
                .rounded(radius)
                .bg(surface)
                .line_height(relative(LINE_HEIGHT))
                .child(run_text(self.text.clone()))
        };
        let Some((id, mode)) = self.copyable else {
            return code(Some(ElementId::from(self.text.clone())))
                .role(Role::Code)
                .aria_label(self.text.clone())
                .into_any_element();
        };

        let state = copy::state(&id, window, cx);
        let copied = state.read(cx).copied;
        let focus = window
            .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let ring = focus_visible(&focus, window);
        let label = if copied {
            self.copied_label
        } else {
            self.copy_label
        };
        let icon = Icon::new(if copied { icons::CHECK } else { icons::COPY })
            .size(font_size / window.rem_size() * ROOT_FONT_SIZE * 0.8125);
        let value = self.copy_value.unwrap_or_else(|| self.text.clone());
        let handler = self.on_copy_change;
        let reset_after = self.copy_reset_after;
        let group: SharedString = format!("{id:?}").into();
        let button = base::Button::new(id.clone())
            .track_focus(&focus)
            .accessibility_label(format!("{label} {}", self.text))
            .line_height(window.text_style().line_height)
            .rounded(radius)
            .text_color(color(if copied {
                palette.success
            } else {
                palette.text_muted
            }))
            .cursor(CursorStyle::PointingHand)
            .on_click(move |_, window, cx| {
                copy::copy(&state, &value, reset_after, handler.clone(), window, cx)
            });
        let content: AnyElement = if mode == CodeCopyMode::Click {
            let button = button
                .min_w_0()
                .gap(length(2.))
                .pr(length(metrics.space_1_5))
                .bg(surface)
                .hover(|style| style.bg(mix(color(palette.text), surface, 0.8)))
                .child(
                    code(None)
                        .bg(gpui::transparent_black())
                        .text_color(color(palette.text)),
                )
                .child(icon);
            focus_ring(button, ring, radius, &theme).into_any_element()
        } else {
            let hidden = mode == CodeCopyMode::Hover && !copied && !ring;
            let button = button
                .size(length(24.))
                .hover(|style| style.text_color(color(palette.accent)))
                .when(hidden, |this| {
                    this.opacity(0.)
                        .group_hover(group.clone(), |style| style.opacity(1.))
                })
                .child(icon);
            let scale = metrics.density_scale;
            // The button takes no height in the line.
            div()
                .flex()
                .items_center()
                .min_w_0()
                .child(code(None).role(Role::Code).aria_label(self.text.clone()))
                .child(
                    div()
                        .flex_none()
                        .my(length(-6.))
                        .ml(length(6. * scale - 8.))
                        .mr(length(6. * scale - 10.))
                        .child(focus_ring(button, ring, radius, &theme)),
                )
                .into_any_element()
        };
        div()
            .id((id.clone(), "code"))
            .group(group)
            .min_w_0()
            .child(content)
            .when(copied, |this| this.child(copy::announcement(id, label)))
            .into_any_element()
    }
}
