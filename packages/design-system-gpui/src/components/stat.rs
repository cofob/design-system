use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, relative, transparent_black,
};

use crate::{
    components::{
        text_flow::{TextPart, line},
        tone::Tone,
    },
    sign_fonts,
    theme::{Size, Theme, color, length},
    tokens::{FONT_WEIGHT_BOLD, FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// The direction of a [`StatTrend`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TrendDirection {
    Up,
    Down,
    Flat,
}

/// Whether the change of a [`StatTrend`] is good. It does not depend on the direction.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum TrendTone {
    #[default]
    Neutral,
    Success,
    Danger,
}

/// How a [`Stat`] changed.
#[derive(Clone, Debug)]
pub struct StatTrend {
    value: SharedString,
    direction: TrendDirection,
    tone: TrendTone,
    label: Option<SharedString>,
}

impl StatTrend {
    pub fn new(direction: TrendDirection, value: impl Into<SharedString>) -> Self {
        Self {
            value: value.into(),
            direction,
            tone: TrendTone::default(),
            label: None,
        }
    }

    pub fn tone(mut self, tone: TrendTone) -> Self {
        self.tone = tone;
        self
    }

    /// Replaces the text that screen readers read before the value, for example "Down, favorable".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    fn name(&self) -> String {
        if let Some(label) = &self.label {
            return format!("{label}: {}", self.value);
        }
        let direction = match self.direction {
            TrendDirection::Up => "Up",
            TrendDirection::Down => "Down",
            TrendDirection::Flat => "No change",
        };
        let tone = match self.tone {
            TrendTone::Neutral => "",
            TrendTone::Success => ", favorable",
            TrendTone::Danger => ", unfavorable",
        };
        format!("{direction}{tone}: {}", self.value)
    }
}

/// One number with its name.
#[derive(IntoElement)]
pub struct Stat {
    id: ElementId,
    label: SharedString,
    value: SharedString,
    unit: Option<SharedString>,
    description: Option<TextPart>,
    trend: Option<StatTrend>,
    size: Size,
}

impl Stat {
    #[track_caller]
    pub fn new(label: impl Into<SharedString>, value: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            label: label.into(),
            value: value.into(),
            unit: None,
            description: None,
            trend: None,
            size: Size::default(),
        }
    }

    /// The default is the place in the source code. Set it for numbers that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn unit(mut self, unit: impl Into<SharedString>) -> Self {
        self.unit = Some(unit.into());
        self
    }

    pub fn description(mut self, description: impl Into<TextPart>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn trend(mut self, trend: StatTrend) -> Self {
        self.trend = Some(trend);
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }
}

impl RenderOnce for Stat {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let small = theme.font_size(metrics.font_sm, window);
        let value_size = theme.font_size(
            match self.size {
                Size::Sm => metrics.font_xl,
                Size::Md => metrics.font_2xl,
                Size::Lg => metrics.font_3xl,
            },
            window,
        );
        let gap = length(metrics.space_1);
        let spoken = match &self.unit {
            Some(unit) => format!("{} {unit}", self.value).into(),
            None => self.value.clone(),
        };
        let trend = self.trend.map(|trend| {
            let colors = match trend.tone {
                TrendTone::Neutral => Tone::Neutral,
                TrendTone::Success => Tone::Success,
                TrendTone::Danger => Tone::Danger,
            }
            .colors(palette);
            div()
                .id("trend")
                .role(Role::Label)
                .aria_value(trend.name())
                .flex()
                .items_center()
                .gap(gap)
                .px(length(metrics.space_2))
                .py(length(metrics.space_0_5))
                .border_1()
                .border_color(if trend.tone == TrendTone::Neutral {
                    colors.border
                } else {
                    transparent_black()
                })
                .rounded_full()
                .bg(colors.surface)
                .text_color(colors.text)
                .text_size(theme.font_size(metrics.font_xs, window))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .map(sign_fonts)
                .child(match trend.direction {
                    TrendDirection::Up => "↑",
                    TrendDirection::Down => "↓",
                    TrendDirection::Flat => "→",
                })
                .child(trend.value)
                .children(match trend.tone {
                    TrendTone::Neutral => None,
                    TrendTone::Success => Some("✓"),
                    TrendTone::Danger => Some("!"),
                })
        });
        div()
            .id(self.id)
            .flex()
            .flex_col()
            .min_w_0()
            .gap(gap)
            .child(line(
                "label",
                div()
                    .text_color(color(palette.text_muted))
                    .text_size(small)
                    .font_weight(FontWeight(FONT_WEIGHT_MEDIUM)),
                self.label.into(),
            ))
            .child(
                div()
                    .id("value")
                    .role(Role::Label)
                    .aria_value(spoken)
                    .flex()
                    .items_baseline()
                    .gap(value_size * 0.25)
                    .text_color(color(palette.text_strong))
                    .text_size(value_size)
                    .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                    .line_height(relative(metrics.line_height_tight))
                    .child(self.value)
                    .when_some(self.unit, |this, unit| {
                        this.child(
                            div()
                                .text_color(color(palette.text_muted))
                                .text_size(gpui::rems((value_size.0 * 0.5).max(small.0)))
                                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                                .child(unit),
                        )
                    }),
            )
            .when(trend.is_some() || self.description.is_some(), |this| {
                this.child(
                    div()
                        .flex()
                        .flex_wrap()
                        .items_center()
                        .gap_x(length(metrics.space_2))
                        .gap_y(gap)
                        .mt(gap)
                        .text_color(color(palette.text_muted))
                        .text_size(small)
                        .children(trend)
                        .children(
                            self.description
                                .map(|description| line("description", div(), description)),
                        ),
                )
            })
    }
}
