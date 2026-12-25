use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, IntoElement, Length, RenderOnce, Styled as _,
    Window, div, prelude::FluentBuilder as _, pulsating_between,
};

use crate::theme::{Theme, color, length, mix};

/// The shape of a [`Skeleton`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SkeletonVariant {
    Text,
    #[default]
    Rectangle,
    Circle,
}

/// A shape in the place of content that loads. Screen readers do not get it.
#[derive(IntoElement)]
pub struct Skeleton {
    id: ElementId,
    variant: SkeletonVariant,
    width: Option<Length>,
    height: Option<Length>,
}

impl Skeleton {
    #[track_caller]
    pub fn new() -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            variant: SkeletonVariant::default(),
            width: None,
            height: None,
        }
    }

    pub fn variant(mut self, variant: SkeletonVariant) -> Self {
        self.variant = variant;
        self
    }

    /// The default is the full width.
    pub fn width(mut self, width: impl Into<Length>) -> Self {
        self.width = Some(width.into());
        self
    }

    pub fn height(mut self, height: impl Into<Length>) -> Self {
        self.height = Some(height.into());
        self
    }
}

impl Default for Skeleton {
    #[track_caller]
    fn default() -> Self {
        Self::new()
    }
}

impl RenderOnce for Skeleton {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let font_size = window.text_style().font_size.to_pixels(window.rem_size());
        let shape = div()
            .flex_none()
            .w_full()
            .min_h(length(metrics.icon_4))
            .bg(mix(
                color(palette.surface_muted),
                color(palette.border),
                0.72,
            ))
            .map(|this| match self.variant {
                SkeletonVariant::Text => {
                    this.h(font_size * 0.85).rounded(length(metrics.radius_md))
                }
                SkeletonVariant::Rectangle => this.rounded(length(metrics.radius_md)),
                SkeletonVariant::Circle => this.rounded_full(),
            })
            .when_some(self.width, |this, width| this.w(width))
            .when_some(self.height, |this, height| this.h(height));
        if cx.reduce_motion() {
            return shape.into_any_element();
        }
        shape
            .with_animation(
                self.id,
                Animation::new(Duration::from_millis(1800))
                    .repeat()
                    .with_easing(pulsating_between(0.72, 1.)),
                |shape, opacity| shape.opacity(opacity),
            )
            .into_any_element()
    }
}
