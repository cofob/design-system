use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, Refineable as _, RenderOnce,
    StyleRefinement, Styled, Window, div, prelude::FluentBuilder as _, relative,
};

use crate::{
    components::text_flow::{TextPart, flow},
    scope,
    theme::{Size, Theme, color},
    tokens::FONT_WEIGHT_NORMAL,
};

/// How strong a [`Text`] is.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum TextTone {
    #[default]
    Default,
    Muted,
    Subtle,
}

/// A paragraph.
#[derive(IntoElement)]
pub struct Text {
    id: ElementId,
    parts: Vec<TextPart>,
    size: Size,
    tone: TextTone,
    lines: Option<usize>,
    style: StyleRefinement,
}

impl Text {
    #[track_caller]
    pub fn new(text: impl Into<TextPart>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            parts: vec![text.into()],
            size: Size::default(),
            tone: TextTone::default(),
            lines: None,
            style: StyleRefinement::default(),
        }
    }

    /// The default is the place in the source code. Set it for texts that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// Adds text, a [`crate::Link`], a [`crate::Code`], or a [`crate::Highlight`].
    pub fn child(mut self, part: impl Into<TextPart>) -> Self {
        self.parts.push(part.into());
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn tone(mut self, tone: TextTone) -> Self {
        self.tone = tone;
        self
    }

    /// Cuts the text after this number of lines. The text must be one piece.
    pub fn lines(mut self, lines: usize) -> Self {
        self.lines = Some(lines);
        self
    }
}

impl Styled for Text {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl RenderOnce for Text {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let mut paragraph = div()
            .min_w_0()
            .text_size(theme.font_size(
                match self.size {
                    Size::Sm => metrics.font_sm,
                    Size::Md => metrics.font_md,
                    Size::Lg => metrics.font_lg,
                },
                window,
            ))
            .line_height(relative(metrics.line_height_normal))
            .text_color(color(match self.tone {
                TextTone::Default => palette.text,
                TextTone::Muted => palette.text_muted,
                TextTone::Subtle => palette.text_subtle,
            }))
            .when_some(self.lines, |this, lines| {
                this.overflow_hidden().line_clamp(lines).text_ellipsis()
            });
        if self.tone == TextTone::Muted && scope::values().table {
            paragraph = paragraph.font_weight(FontWeight(FONT_WEIGHT_NORMAL));
        }
        paragraph.style().refine(&self.style);
        flow(paragraph, self.parts, true).id(self.id)
    }
}
