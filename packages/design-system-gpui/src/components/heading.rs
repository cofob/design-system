use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, Refineable as _, RenderOnce,
    Role, StatefulInteractiveElement as _, StyleRefinement, Styled, Window, div,
    prelude::FluentBuilder as _, relative,
};

use crate::{
    components::text_flow::{TextPart, flow, label},
    theme::{Theme, color},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// The size of a [`Heading`] that differs from its level.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HeadingSize {
    Sm,
    Md,
    Lg,
    Xl,
    Xl2,
}

/// The title of a page or a section.
#[derive(IntoElement)]
pub struct Heading {
    id: Option<ElementId>,
    place: ElementId,
    parts: Vec<TextPart>,
    level: usize,
    size: Option<HeadingSize>,
    lines: Option<usize>,
    style: StyleRefinement,
}

impl Heading {
    #[track_caller]
    pub fn new(text: impl Into<TextPart>) -> Self {
        Self {
            id: None,
            place: ElementId::CodeLocation(*std::panic::Location::caller()),
            parts: vec![text.into()],
            level: 2,
            size: None,
            lines: None,
            style: StyleRefinement::default(),
        }
    }

    /// The default is the place in the source code with the text. Set it if one place makes headings with the same text.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = Some(id.into());
        self
    }

    /// Adds text, a [`crate::BlueLine`], or a [`crate::Link`].
    pub fn child(mut self, part: impl Into<TextPart>) -> Self {
        self.parts.push(part.into());
        self
    }

    /// From 1 to 6. The default is 2.
    pub fn level(mut self, level: usize) -> Self {
        self.level = level.clamp(1, 6);
        self
    }

    /// The default follows the level.
    pub fn size(mut self, size: HeadingSize) -> Self {
        self.size = Some(size);
        self
    }

    /// Cuts the text after this number of lines. The text must be one piece.
    pub fn lines(mut self, lines: usize) -> Self {
        self.lines = Some(lines);
        self
    }
}

impl Styled for Heading {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl RenderOnce for Heading {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let size = match (self.size, self.level) {
            (None, 1) => metrics.font_5xl,
            (Some(HeadingSize::Xl2), _) | (None, 2) => metrics.font_4xl,
            (Some(HeadingSize::Xl), _) | (None, 3) => metrics.font_3xl,
            (Some(HeadingSize::Lg), _) | (None, 4) => metrics.font_2xl,
            (Some(HeadingSize::Md), _) | (None, 5) => metrics.font_xl,
            (Some(HeadingSize::Sm), _) | (None, _) => metrics.font_lg,
        };
        let mut heading = div()
            .min_w_0()
            .text_size(theme.font_size(size, window))
            .line_height(relative(metrics.line_height_tight))
            .font_weight(FontWeight(if self.level == 1 {
                FONT_WEIGHT_SEMIBOLD
            } else {
                FONT_WEIGHT_MEDIUM
            }))
            .text_color(color(theme.palette.text_strong))
            .when_some(self.lines, |this, lines| {
                this.overflow_hidden().line_clamp(lines).text_ellipsis()
            });
        heading.style().refine(&self.style);
        let name = label(&self.parts);
        flow(heading, self.parts, false)
            .id(self.id.unwrap_or_else(|| (self.place, name.clone()).into()))
            .role(Role::Heading)
            .aria_label(name)
            .aria_level(self.level)
    }
}
