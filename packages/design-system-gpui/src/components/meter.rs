use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px, relative,
};

use crate::{
    components::progress::{header, track},
    theme::{Theme, color, length},
};

/// A value in a known range, for example the used space of a disk.
#[derive(IntoElement)]
pub struct Meter {
    id: ElementId,
    label: SharedString,
    value: f64,
    min: f64,
    max: f64,
    low: Option<f64>,
    high: Option<f64>,
    optimum: Option<f64>,
    value_label: Option<SharedString>,
    show_label: bool,
    show_value: bool,
    show_thresholds: bool,
}

impl Meter {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>, value: f64) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            value,
            min: 0.,
            max: 100.,
            low: None,
            high: None,
            optimum: None,
            value_label: None,
            show_label: true,
            show_value: true,
            show_thresholds: true,
        }
    }

    pub fn min(mut self, min: f64) -> Self {
        self.min = min;
        self
    }

    /// The default is 100.
    pub fn max(mut self, max: f64) -> Self {
        self.max = max;
        self
    }

    /// Values up to this one are low.
    pub fn low(mut self, low: f64) -> Self {
        self.low = Some(low);
        self
    }

    /// Values from this one are high.
    pub fn high(mut self, high: f64) -> Self {
        self.high = Some(high);
        self
    }

    /// The best value. The part of the range with it is green, the next one yellow, and the last one red. The
    /// default is the middle of the range.
    pub fn optimum(mut self, optimum: f64) -> Self {
        self.optimum = Some(optimum);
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

    /// Shows marks at the low and the high value.
    pub fn show_thresholds(mut self, show_thresholds: bool) -> Self {
        self.show_thresholds = show_thresholds;
        self
    }

    fn part(&self, value: f64) -> f64 {
        if self.max > self.min && !value.is_nan() {
            (value.clamp(self.min, self.max) - self.min) / (self.max - self.min)
        } else {
            0.
        }
    }

    /// How far the value is from the part of the range with the optimum: 0, 1, or 2 parts. Nothing without parts.
    fn distance(&self) -> Option<u8> {
        if self.low.is_none() && self.high.is_none() {
            return None;
        }
        let (low, high) = (self.low.unwrap_or(self.min), self.high.unwrap_or(self.max));
        let optimum = self.optimum.unwrap_or(f64::midpoint(self.min, self.max));
        let value = self.value;
        Some(if optimum < low {
            u8::from(value > low) + u8::from(value > high)
        } else if optimum > high {
            u8::from(value < high) + u8::from(value < low)
        } else {
            u8::from(value < low || value > high)
        })
    }
}

impl RenderOnce for Meter {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let palette = theme.palette;
        let part = self.part(self.value);
        let fill = color(match self.distance() {
            None => palette.accent,
            Some(0) => palette.success,
            Some(1) => palette.warning,
            Some(_) => palette.danger,
        });
        let thresholds: Vec<f32> = [self.low, self.high]
            .into_iter()
            .flatten()
            .filter(|value| self.show_thresholds && *value > self.min && *value < self.max)
            .map(|value| self.part(value) as f32)
            .collect();
        let value_label = self
            .value_label
            .unwrap_or_else(|| format!("{}%", (part * 100.).round()).into());
        div()
            .id(self.id)
            .role(Role::Meter)
            .aria_label(self.label.clone())
            .aria_value(value_label.clone())
            .aria_min_numeric_value(self.min)
            .aria_max_numeric_value(self.max)
            .when(self.value.is_finite(), |this| {
                this.aria_numeric_value(self.value)
            })
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .gap(length(theme.metrics.space_2))
            .children(header(
                self.show_label.then_some(self.label),
                self.show_value.then_some(value_label),
                &theme,
                window,
            ))
            .child(
                track(&theme)
                    .child(
                        div()
                            .h_full()
                            .w(relative(part as f32))
                            .rounded_full()
                            .bg(fill),
                    )
                    .children(thresholds.into_iter().map(|part| {
                        div()
                            .absolute()
                            .top(px(-3.))
                            .bottom(px(-3.))
                            .left(relative(part))
                            .ml(px(-1.))
                            .w(px(2.))
                            .bg(color(palette.text_strong))
                    })),
            )
    }
}
