use gpui::{
    App, ElementId, ImageSource, InteractiveElement as _, IntoElement, ObjectFit,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledImage as _, Window, div, img, prelude::FluentBuilder as _,
};

use crate::{
    components::text_flow::{TextPart, line},
    theme::{Theme, color, length},
};

/// An image as wide as its place.
#[derive(IntoElement)]
pub struct ResponsiveImage {
    id: ElementId,
    alt: SharedString,
    image: ImageSource,
    dark: Option<(ImageSource, SharedString)>,
    caption: Option<TextPart>,
    aspect_ratio: f32,
    fit: ObjectFit,
}

impl ResponsiveImage {
    /// `alt` describes the image for screen readers. An empty text hides it from them.
    #[track_caller]
    pub fn new(image: impl Into<ImageSource>, alt: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            alt: alt.into(),
            image: image.into(),
            dark: None,
            caption: None,
            aspect_ratio: 16. / 9.,
            fit: ObjectFit::Cover,
        }
    }

    /// The default is the place in the source code. Set it for images that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// Another image for the dark theme.
    pub fn dark_image(
        mut self,
        image: impl Into<ImageSource>,
        alt: impl Into<SharedString>,
    ) -> Self {
        self.dark = Some((image.into(), alt.into()));
        self
    }

    pub fn caption(mut self, caption: impl Into<TextPart>) -> Self {
        self.caption = Some(caption.into());
        self
    }

    /// The width divided by the height. The place of the image has this shape before the image is loaded. The
    /// default is 16 / 9.
    pub fn aspect_ratio(mut self, ratio: f32) -> Self {
        self.aspect_ratio = ratio;
        self
    }

    /// The default cuts the image to the shape of its place.
    pub fn fit(mut self, fit: ObjectFit) -> Self {
        self.fit = fit;
        self
    }
}

impl RenderOnce for ResponsiveImage {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (image, alt) = match self.dark {
            Some(dark) if theme.dark => dark,
            _ => (self.image, self.alt),
        };
        div()
            .id(self.id)
            .w_full()
            .min_w_0()
            .child(
                div()
                    .id("image")
                    .when(!alt.is_empty(), |this| {
                        this.role(Role::Image).aria_label(alt)
                    })
                    .relative()
                    .w_full()
                    .aspect_ratio(self.aspect_ratio)
                    .rounded(length(metrics.radius_lg))
                    .bg(color(palette.surface_muted))
                    .child(
                        img(image)
                            .absolute()
                            .inset_0()
                            .size_full()
                            .rounded(length(metrics.radius_lg))
                            .object_fit(self.fit),
                    ),
            )
            .when_some(self.caption, |this, caption| {
                this.child(line(
                    "caption",
                    div()
                        .pt(length(metrics.space_2))
                        .text_color(color(palette.text_muted))
                        .text_size(theme.font_size(metrics.font_sm, window)),
                    caption,
                ))
            })
    }
}
