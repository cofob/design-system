use gpui::Hsla;

use crate::{theme::color, tokens::Palette};

/// The meaning of a color.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Tone {
    #[default]
    Neutral,
    Accent,
    Info,
    Success,
    Warning,
    Danger,
}

/// The colors of a box with a tone.
pub(crate) struct ToneColors {
    pub(crate) text: Hsla,
    pub(crate) surface: Hsla,
    pub(crate) border: Hsla,
}

impl Tone {
    pub(crate) fn colors(self, palette: &Palette) -> ToneColors {
        let (text, surface, border) = match self {
            Self::Neutral => (palette.text_muted, palette.surface_muted, palette.border),
            Self::Accent => (palette.accent, palette.accent_soft, palette.accent),
            Self::Info => (palette.info, palette.info_surface, palette.info_border),
            Self::Success => (
                palette.success,
                palette.success_surface,
                palette.success_border,
            ),
            Self::Warning => (
                palette.warning,
                palette.warning_surface,
                palette.warning_border,
            ),
            Self::Danger => (
                palette.danger,
                palette.danger_surface,
                palette.danger_border,
            ),
        };
        ToneColors {
            text: color(text),
            surface: color(surface),
            border: color(border),
        }
    }

    /// The word that screen readers read before the text.
    pub(crate) fn label(self) -> Option<&'static str> {
        match self {
            Self::Neutral | Self::Accent => None,
            Self::Info => Some("Information"),
            Self::Success => Some("Success"),
            Self::Warning => Some("Warning"),
            Self::Danger => Some("Error"),
        }
    }
}
