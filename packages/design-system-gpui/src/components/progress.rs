use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, Div, ElementId, FontWeight, InteractiveElement as _,
    IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, ease_in_out,
    prelude::FluentBuilder as _, pulsating_between, relative,
};

use crate::{
    theme::{Theme, color, length, tabular_numbers},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// How much of a task is done.
#[derive(IntoElement)]
pub struct Progress {
    id: ElementId,
    label: SharedString,
    value: Option<f64>,
    max: f64,
    value_label: Option<SharedString>,
    show_label: bool,
    show_value: bool,
    animated: bool,
}

impl Progress {
    /// Without a value, the bar only shows that something runs.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            value: None,
            max: 100.,
            value_label: None,
            show_label: true,
            show_value: true,
            animated: false,
        }
    }

    pub fn value(mut self, value: impl Into<Option<f64>>) -> Self {
        self.value = value.into();
        self
    }

    /// The default is 100.
    pub fn max(mut self, max: f64) -> Self {
        if max.is_finite() && max > 0. {
            self.max = max;
        }
        self
    }

    /// The text of the value. The default is the percentage.
    pub fn value_label(mut self, label: impl Into<SharedString>) -> Self {
        self.value_label = Some(label.into());
        self
    }

    /// Screen readers always get the label.
    pub fn show_label(mut self, show_label: bool) -> Self {
        self.show_label = show_label;
        self
    }

    pub fn show_value(mut self, show_value: bool) -> Self {
        self.show_value = show_value;
        self
    }

    /// Shows a slow pulse while the task runs.
    pub fn animated(mut self, animated: bool) -> Self {
        self.animated = animated;
        self
    }
}

/// The label and the value above a bar.
pub(crate) fn header(
    label: Option<SharedString>,
    value: Option<SharedString>,
    theme: &Theme,
    window: &Window,
) -> Option<Div> {
    if label.is_none() && value.is_none() {
        return None;
    }
    let (palette, metrics) = (theme.palette, theme.metrics);
    Some(
        div()
            .flex()
            .items_baseline()
            .justify_between()
            .gap(length(metrics.space_3))
            .child(
                div()
                    .min_w_0()
                    .text_color(color(palette.text_strong))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .children(label),
            )
            .children(value.map(|value| {
                div()
                    .flex_none()
                    .font_features(tabular_numbers())
                    .text_color(color(palette.text_muted))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .child(value)
            })),
    )
}

/// The empty bar.
pub(crate) fn track(theme: &Theme) -> Div {
    div()
        .relative()
        .w_full()
        .h(length(theme.metrics.icon_5 / 2.))
        .rounded_full()
        .bg(color(theme.palette.border))
}

impl RenderOnce for Progress {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let value = self.value.map(|value| {
            let value = if value.is_nan() { 0. } else { value };
            value.clamp(0., self.max)
        });
        let part = value.unwrap_or(0.) / self.max;
        let value_label = self.value_label.unwrap_or_else(|| match value {
            Some(_) => format!("{}%", (part * 100.).round()).into(),
            None => "In progress".into(),
        });
        let moves = !cx.reduce_motion();
        let bar = div()
            .h_full()
            .rounded_full()
            .bg(color(theme.palette.accent));
        let track = track(&theme).overflow_hidden().map(|this| {
            if value.is_none() {
                let bar = bar.absolute().top_0().w(relative(0.4)).left(relative(0.3));
                return if moves {
                    this.child(
                        bar.with_animation(
                            "slide",
                            Animation::new(Duration::from_millis(1600))
                                .repeat()
                                .with_easing(ease_in_out),
                            |bar, time| bar.left(relative(-0.4 + 1.4 * time)),
                        ),
                    )
                } else {
                    this.child(bar)
                };
            }
            let bar = bar.w(relative(part as f32));
            if self.animated && moves {
                this.child(
                    bar.with_animation(
                        "pulse",
                        Animation::new(Duration::from_millis(1400))
                            .repeat()
                            .with_easing(pulsating_between(0.58, 1.)),
                        |bar, opacity| bar.opacity(opacity),
                    ),
                )
            } else {
                this.child(bar)
            }
        });
        div()
            .id(self.id)
            .role(Role::ProgressIndicator)
            .aria_label(self.label.clone())
            .aria_value(value_label.clone())
            .aria_min_numeric_value(0.)
            .aria_max_numeric_value(self.max)
            .when_some(value, |this, value| this.aria_numeric_value(value))
            .flex()
            .flex_col()
            .w_full()
            .gap(length(metrics.space_2))
            .children(header(
                self.show_label.then_some(self.label),
                self.show_value.then_some(value_label),
                &theme,
                window,
            ))
            .child(track)
    }
}
