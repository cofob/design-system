//! The copy button of a code block.

use std::time::Duration;

use gpui::{
    App, CursorStyle, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    FONT_FAMILY,
    components::copy,
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The texts of a copy button. Screen readers read a longer name.
#[derive(Clone)]
pub(crate) struct CopyLabels {
    pub(crate) copy: SharedString,
    pub(crate) copied: SharedString,
    pub(crate) reset_after: Duration,
}

impl CopyLabels {
    pub(crate) fn new(copy: &'static str) -> Self {
        Self {
            copy: copy.into(),
            copied: "Copied".into(),
            reset_after: copy::RESET_AFTER,
        }
    }
}

#[derive(IntoElement)]
pub(crate) struct CodeCopy {
    pub(crate) id: ElementId,
    pub(crate) value: SharedString,
    pub(crate) labels: CopyLabels,
    pub(crate) name: SharedString,
    pub(crate) copied_name: SharedString,
}

/// Keeps the visible label in the name when the application changes the label.
pub(crate) fn accessible_name(
    label: &SharedString,
    name: String,
    position: Option<usize>,
) -> SharedString {
    if name.to_lowercase().contains(&label.to_lowercase()) {
        return name.into();
    }
    match position {
        Some(position) => format!("{label} {position}").into(),
        None => label.clone(),
    }
}

impl RenderOnce for CodeCopy {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let state = copy::state(&self.id, window, cx);
        let copied = state.read(cx).copied;
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let (label, name) = if copied {
            (self.labels.copied.clone(), self.copied_name)
        } else {
            (self.labels.copy.clone(), self.name)
        };
        let radius = length(metrics.radius_sm);
        let (value, reset_after) = (self.value, self.labels.reset_after);
        let button = base::Button::new(self.id.clone())
            .track_focus(&focus)
            .accessibility_label(name)
            .flex_none()
            .min_h(length(metrics.control_height_xs))
            .px(length(metrics.space_2))
            .border_1()
            .border_color(gpui::transparent_black())
            .rounded(radius)
            .font_family(FONT_FAMILY)
            .text_size(length(metrics.font_xs.large))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .line_height(relative(1.))
            .text_color(color(if copied {
                palette.success
            } else {
                palette.accent
            }))
            .cursor(CursorStyle::PointingHand)
            .hover(|style| {
                style
                    .border_color(color(palette.border))
                    .bg(color(palette.surface_raised))
            })
            .on_click(move |_, window, cx| {
                copy::copy(&state, &value, reset_after, None, window, cx)
            })
            .child(label);
        div()
            .id((self.id.clone(), "copy"))
            .flex()
            .flex_none()
            .child(focus_ring(
                button,
                focus_visible(&focus, window),
                radius,
                &theme,
            ))
            .when(copied, |this| {
                this.child(copy::announcement(self.id, "Copied to clipboard.".into()))
            })
    }
}
