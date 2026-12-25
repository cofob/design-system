//! The mark on the corner of a button or an avatar.

use gpui::{
    FontWeight, IntoElement, ParentElement as _, SharedString, Styled as _, div,
    prelude::FluentBuilder as _, px, relative,
};

use crate::{
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_BOLD,
};

/// A count, or `true` for a dot. Zero shows nothing.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum CornerBadge {
    #[default]
    None,
    Count(u32),
    Dot,
}

impl From<u32> for CornerBadge {
    fn from(count: u32) -> Self {
        if count == 0 {
            Self::None
        } else {
            Self::Count(count)
        }
    }
}

impl From<bool> for CornerBadge {
    fn from(dot: bool) -> Self {
        if dot { Self::Dot } else { Self::None }
    }
}

impl CornerBadge {
    /// The visible text. A dot has an empty text.
    fn text(self) -> Option<SharedString> {
        match self {
            Self::None | Self::Count(0) => None,
            Self::Count(100..) => Some("99+".into()),
            Self::Count(count) => Some(count.to_string().into()),
            Self::Dot => Some(SharedString::default()),
        }
    }

    /// The name of the element together with its badge.
    pub(crate) fn name(self, name: &SharedString, label: Option<&SharedString>) -> SharedString {
        let Some(text) = self.text() else {
            return name.clone();
        };
        let badge = match label {
            Some(label) => label.as_ref(),
            None if text.is_empty() => "new",
            None => text.as_ref(),
        };
        if name.is_empty() {
            badge.to_string().into()
        } else {
            format!("{name}, {badge}").into()
        }
    }

    /// `outset` is the distance from the corner to the outside, for a count and for a dot.
    pub(crate) fn render(self, outset: (f32, f32), theme: &Theme) -> Option<impl IntoElement> {
        let text = self.text()?;
        let (palette, metrics) = (theme.palette, theme.metrics);
        let dot = text.is_empty();
        let (height, outset) = if dot {
            (10. * metrics.density_scale, outset.1)
        } else {
            (metrics.icon_4_5, outset.0)
        };
        // The canvas around the badge separates it from the element.
        let edge = px(2.);
        Some(
            div()
                .absolute()
                .top(-length(outset))
                .right(-length(outset))
                .m(-edge)
                .border(edge)
                .border_color(color(palette.canvas))
                .rounded_full()
                .bg(color(palette.canvas))
                .child(
                    div()
                        .flex()
                        .justify_center()
                        .items_center()
                        .min_w(length(height))
                        .h(length(height))
                        .when(!dot, |this| this.px(length((height - 8.) / 2.)))
                        .rounded_full()
                        .bg(color(palette.accent))
                        .text_size(length((11. * metrics.density_scale).max(10.)))
                        .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                        .text_color(color(palette.accent_contrast))
                        .line_height(relative(1.))
                        .child(text),
                ),
        )
    }
}
