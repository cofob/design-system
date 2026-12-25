use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, relative,
};

use crate::{
    components::{
        selectable::run_text,
        text_flow::{TextPart, flow, line},
    },
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The place of the caption of a [`Figure`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum CaptionPosition {
    Top,
    #[default]
    Bottom,
}

/// An image, code, or a table with a caption.
#[derive(IntoElement)]
pub struct Figure {
    id: ElementId,
    content: AnyElement,
    caption: Option<TextPart>,
    caption_position: CaptionPosition,
    label: SharedString,
    number: Option<SharedString>,
    credit: Option<TextPart>,
}

impl Figure {
    pub fn new(id: impl Into<ElementId>, content: impl IntoElement) -> Self {
        Self {
            id: id.into(),
            content: content.into_any_element(),
            caption: None,
            caption_position: CaptionPosition::default(),
            label: "Figure".into(),
            number: None,
            credit: None,
        }
    }

    pub fn caption(mut self, caption: impl Into<TextPart>) -> Self {
        self.caption = Some(caption.into());
        self
    }

    pub fn caption_position(mut self, position: CaptionPosition) -> Self {
        self.caption_position = position;
        self
    }

    /// The word before the number. The default is "Figure".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Without a number, the label is not visible.
    pub fn number(mut self, number: impl Into<SharedString>) -> Self {
        self.number = Some(number.into());
        self
    }

    /// The source of the content.
    pub fn credit(mut self, credit: impl Into<TextPart>) -> Self {
        self.credit = Some(credit.into());
        self
    }
}

impl RenderOnce for Figure {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let number: Option<SharedString> = self
            .number
            .map(|number| format!("{} {number}.", self.label).into());
        let texts = [
            number.as_ref(),
            self.caption.as_ref().map(|caption| &caption.label),
        ];
        let name = texts
            .into_iter()
            .flatten()
            .map(SharedString::as_ref)
            .collect::<Vec<_>>()
            .join(" ");
        let mut parts: Vec<TextPart> = Vec::new();
        if let Some(number) = number {
            let text = div()
                .id("number")
                .role(Role::Label)
                .aria_value(number.clone())
                .text_color(color(palette.text_strong))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .child(run_text(format!("{number} ")));
            parts.push(TextPart::element(number, text));
        }
        parts.extend(self.caption);
        let caption = (!parts.is_empty() || self.credit.is_some()).then(|| {
            div()
                .min_w_0()
                .text_color(color(palette.text_muted))
                .text_size(theme.font_size(metrics.font_sm, window))
                .line_height(relative(metrics.line_height_normal))
                .when(!parts.is_empty(), |this| {
                    this.child(flow(div(), parts, true).id("caption"))
                })
                .when_some(self.credit, |this, credit| {
                    let text = div().text_size(theme.font_size(metrics.font_xs, window));
                    this.child(line("credit", text, credit))
                })
        });
        let content = div().min_w_0().child(self.content);
        let figure = div()
            .id(self.id)
            .role(Role::Figure)
            .aria_label(name)
            .flex()
            .flex_col()
            .min_w_0()
            .gap(length(metrics.space_2));
        match self.caption_position {
            CaptionPosition::Top => figure.children(caption).child(content),
            CaptionPosition::Bottom => figure.child(content).children(caption),
        }
    }
}
