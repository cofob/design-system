use gpui::{
    AnyElement, App, ElementId, ImageSource, InteractiveElement as _, IntoElement,
    ParentElement as _, Pixels, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px,
};

use crate::{
    components::{picture::Picture, text_flow::TextPart},
    scope,
};

/// An image in a line of text. Its size follows the text.
#[derive(IntoElement)]
pub struct InlineEmoji {
    id: ElementId,
    image: ImageSource,
    alt: SharedString,
    size: Option<f32>,
    repaint: bool,
}

impl InlineEmoji {
    /// `alt` describes the image for screen readers. An empty text hides it from them.
    #[track_caller]
    pub fn new(image: impl Into<ImageSource>, alt: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            image: image.into(),
            alt: alt.into(),
            size: None,
            repaint: false,
        }
    }

    /// The default is the place in the source code. Set it for images that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// The width and the height in pixels at a zoom of 1. The default is 1.25 times the size of the text.
    pub fn size(mut self, size: f32) -> Self {
        self.size = Some(size);
        self
    }

    /// Draws the image in the text color. Use it for images with one color.
    pub fn repaint(mut self, repaint: bool) -> Self {
        self.repaint = repaint;
        self
    }
}

impl From<InlineEmoji> for TextPart {
    fn from(emoji: InlineEmoji) -> Self {
        Self::element(emoji.alt.clone(), emoji)
    }
}

/// The place of an emoji, a little below the baseline of the text.
pub(crate) fn emoji_box(
    id: ElementId,
    alt: SharedString,
    size: Option<f32>,
    window: &Window,
    content: impl IntoElement,
) -> AnyElement {
    let font_size = window.text_style().font_size.to_pixels(window.rem_size());
    let side = size.map_or(font_size * 1.25, |size| {
        crate::length(size).to_pixels(window.rem_size())
    });
    div()
        .id(id)
        .when(!alt.is_empty(), |this| {
            this.role(Role::Image).aria_label(alt)
        })
        .relative()
        .flex_none()
        .size(side)
        .bottom(below_baseline(font_size, window))
        .child(content)
        .into_any_element()
}

/// gpui aligns the bottoms of the lines, so an emoji in a line moves up.
fn below_baseline(font_size: Pixels, window: &Window) -> Pixels {
    if !scope::values().inline {
        return px(0.);
    }
    let style = window.text_style();
    let line = style
        .line_height
        .to_pixels(style.font_size, window.rem_size());
    let text = window.text_system();
    let font = text.resolve_font(&style.font());
    let descent = text.descent(font, font_size).abs();
    (line - text.ascent(font, font_size) - descent) / 2. + descent - font_size * 0.2
}

impl RenderOnce for InlineEmoji {
    fn render(self, window: &mut Window, _: &mut App) -> impl IntoElement {
        let picture = Picture {
            id: "picture".into(),
            source: self.image,
            color: self.repaint.then(|| window.text_style().color),
            playing: false,
        };
        emoji_box(self.id, self.alt, self.size, window, picture)
    }
}
