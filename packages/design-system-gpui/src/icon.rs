use gpui::{
    App, IntoElement, RenderOnce, Styled as _, Svg, Transformation, Window, percentage, svg,
};

use crate::theme::{Density, Theme, length};

/// An SVG icon in the color of the text around it.
#[derive(IntoElement)]
pub struct Icon {
    svg: Svg,
    size: Option<f32>,
}

impl Icon {
    /// `data` is the text of an SVG file, for example from `include_bytes!`.
    pub fn new(data: impl AsRef<[u8]>) -> Self {
        Self {
            svg: svg().data(data.as_ref()),
            size: None,
        }
    }

    /// The size in pixels at a zoom of 1. The default follows the density.
    pub fn size(mut self, size: f32) -> Self {
        self.size = Some(size);
        self
    }

    /// Turns the icon. 1 is a full turn.
    pub(crate) fn turned(mut self, turns: f32) -> Self {
        self.svg = self
            .svg
            .with_transformation(Transformation::rotate(percentage(turns)));
        self
    }
}

impl RenderOnce for Icon {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let size = self.size.unwrap_or(match theme.density {
            Density::Comfortable => theme.metrics.icon_6,
            Density::Compact | Density::Dense => theme.metrics.icon_4_5,
        });
        self.svg
            .size(length(size))
            .flex_none()
            .text_color(window.text_style().color)
    }
}
