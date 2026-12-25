use gpui::{
    App, Div, ElementId, FontWeight, IntoElement, ParentElement as _, Rems, RenderOnce,
    SharedString, Styled as _, Window, div, prelude::FluentBuilder as _, relative,
    transparent_black,
};

use crate::{
    components::{
        text_flow::{TextPart, raise},
        tone::Tone,
    },
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// How a [`Badge`] shows its tone.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum BadgeVariant {
    #[default]
    Soft,
    Solid,
    Outline,
}

/// A short status next to a title or in a list.
#[derive(IntoElement)]
pub struct Badge {
    id: ElementId,
    label: SharedString,
    tone: Tone,
    variant: BadgeVariant,
    size: Size,
}

impl Badge {
    #[track_caller]
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            label: label.into(),
            tone: Tone::default(),
            variant: BadgeVariant::default(),
            size: Size::default(),
        }
    }

    /// The default is the place in the source code. Set it for badges that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    pub fn variant(mut self, variant: BadgeVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }
}

impl From<Badge> for TextPart {
    fn from(badge: Badge) -> Self {
        Self::element(badge.label.clone(), badge)
    }
}

fn pill_font_size(size: Size, theme: &Theme, window: &Window) -> Rems {
    match size {
        Size::Sm => length(11.),
        Size::Md => theme.font_size(theme.metrics.font_xs, window),
        Size::Lg => theme.font_size(theme.metrics.font_sm, window),
    }
}

/// The box of a badge and of a tag.
pub(crate) fn pill(tone: Tone, size: Size, theme: &Theme, window: &Window) -> Div {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let colors = tone.colors(palette);
    div()
        .flex()
        .flex_none()
        .items_center()
        .max_w_full()
        .rounded_full()
        .bg(colors.surface)
        .text_color(colors.text)
        .text_size(pill_font_size(size, theme, window))
        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
        .line_height(relative(1.25))
        .map(|this| match size {
            Size::Sm => this
                .px(length(metrics.space_1_5))
                .py(length(metrics.space_0_5)),
            Size::Md => this.px(length(metrics.space_2)),
            Size::Lg => this
                .px(length(metrics.space_3))
                .py(length(metrics.space_1_5)),
        })
}

impl RenderOnce for Badge {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let colors = self.tone.colors(palette);
        let (background, text, border) = match (self.variant, self.tone) {
            (BadgeVariant::Soft, _) => (colors.surface, colors.text, None),
            (BadgeVariant::Outline, _) => (transparent_black(), colors.text, Some(colors.text)),
            (BadgeVariant::Solid, Tone::Neutral) => {
                (color(palette.text_strong), color(palette.canvas), None)
            }
            (BadgeVariant::Solid, Tone::Accent) => {
                (colors.text, color(palette.accent_contrast), None)
            }
            (BadgeVariant::Solid, _) => (colors.text, color(palette.canvas), None),
        };
        let font_size = pill_font_size(self.size, &theme, window).to_pixels(window.rem_size());
        pill(self.tone, self.size, &theme, window)
            .relative()
            .top(-raise(font_size, 1.25, window))
            .justify_center()
            .min_h(length(metrics.icon_6))
            .when(self.size == Size::Md, |this| {
                this.py(length(metrics.space_1))
            })
            .when_some(border, |this, border| this.border_1().border_color(border))
            .bg(background)
            .text_color(text)
            .child(gpui::Text::new(self.id, self.label))
    }
}
