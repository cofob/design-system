use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Transformation, Window, div, percentage, prelude::FluentBuilder as _, relative,
    svg,
};

use crate::{
    theme::{Size, Theme, color, length, tabular_numbers},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

type FormatValue = Box<dyn Fn(f64, f64, f64) -> SharedString>;

/// How much of a task is done, as a circle.
#[derive(IntoElement)]
pub struct CircularProgress {
    id: ElementId,
    label: SharedString,
    value: f64,
    max: f64,
    size: Size,
    animated: bool,
    show_value: bool,
    format_value: Option<FormatValue>,
}

impl CircularProgress {
    /// The label is the name for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>, value: f64) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            value,
            max: 100.,
            size: Size::default(),
            animated: false,
            show_value: true,
            format_value: None,
        }
    }

    /// The default is 100.
    pub fn max(mut self, max: f64) -> Self {
        if max.is_finite() && max > 0. {
            self.max = max;
        }
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// Turns the circle while the task runs.
    pub fn animated(mut self, animated: bool) -> Self {
        self.animated = animated;
        self
    }

    pub fn show_value(mut self, show_value: bool) -> Self {
        self.show_value = show_value;
        self
    }

    /// Makes the text from the percentage, the value, and the maximum. The default is the percentage.
    pub fn format_value(
        mut self,
        format: impl Fn(f64, f64, f64) -> SharedString + 'static,
    ) -> Self {
        self.format_value = Some(Box::new(format));
        self
    }
}

impl RenderOnce for CircularProgress {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let scale = metrics.density_scale;
        let size = length(match self.size {
            Size::Sm => (44. * scale).max(42.),
            Size::Md => (56. * scale).max(50.),
            Size::Lg => 72. * scale,
        });
        let value = if self.value.is_finite() {
            self.value.clamp(0., self.max)
        } else {
            0.
        };
        let percent = (value / self.max * 100.).round();
        let text = match &self.format_value {
            Some(format) => format(percent, value, self.max),
            None => format!("{percent}%").into(),
        };
        let circle = |part: f64| {
            let all = std::f64::consts::TAU * 18.;
            let data = format!(
                r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="black" stroke-width="4" stroke-linecap="round" stroke-dasharray="{} {all}" transform="rotate(-90 22 22)"/></svg>"#,
                all * part
            );
            svg().data(data.as_bytes()).size(size)
        };
        let turns = self.animated && !cx.reduce_motion();
        div()
            .id(self.id)
            .role(Role::ProgressIndicator)
            .aria_label(self.label)
            .aria_value(text.clone())
            .aria_min_numeric_value(0.)
            .aria_max_numeric_value(self.max)
            .aria_numeric_value(value)
            .relative()
            .flex()
            .flex_none()
            .items_center()
            .justify_center()
            .size(size)
            .child(
                circle(1.)
                    .absolute()
                    .inset_0()
                    .text_color(color(palette.border)),
            )
            // The round ends would show a dot at zero.
            .when(percent > 0., |this| {
                let line = circle(percent / 100.)
                    .absolute()
                    .inset_0()
                    .text_color(color(palette.accent));
                if turns {
                    this.child(line.with_animation(
                        "turn",
                        Animation::new(Duration::from_millis(900)).repeat(),
                        |line, time| {
                            line.with_transformation(Transformation::rotate(percentage(time)))
                        },
                    ))
                } else {
                    this.child(line)
                }
            })
            .when(self.show_value, |this| {
                this.child(
                    div()
                        .font_features(tabular_numbers())
                        .text_color(color(palette.text_strong))
                        .text_size(if self.size == Size::Sm {
                            length(10.)
                        } else {
                            theme.font_size(metrics.font_xs, window)
                        })
                        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                        .line_height(relative(1.))
                        .child(text),
                )
            })
    }
}
