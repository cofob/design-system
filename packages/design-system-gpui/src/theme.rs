use std::sync::{Arc, LazyLock};

use gpui::{
    App, BoxShadow, FontFeatures, Global, Hsla, Rems, Rgba, Subscription, Window, WindowAppearance,
    point, px, rems, rgba,
};

use crate::{
    scope,
    tokens::{FontSize, Metrics, Palette, Shadow},
};

/// The root font size that the tokens use.
pub(crate) const ROOT_FONT_SIZE: f32 = 16.;

/// The color theme of the application.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ColorMode {
    Light,
    Dark,
    /// Follows the system.
    #[default]
    System,
}

/// The size step of controls, text, and spacing.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Density {
    Comfortable,
    #[default]
    Compact,
    Dense,
}

/// The size of a control.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Size {
    Sm,
    #[default]
    Md,
    Lg,
}

#[derive(Clone, Copy)]
struct Settings {
    color_mode: ColorMode,
    density: Density,
    high_contrast: bool,
    zoom: f32,
}

impl Global for Settings {}

/// The colors and sizes at one place in a window.
#[derive(Clone, Copy, Debug)]
pub struct Theme {
    pub palette: &'static Palette,
    pub metrics: &'static Metrics,
    pub density: Density,
    pub dark: bool,
}

pub(crate) fn init(cx: &mut App) {
    cx.set_global(Settings {
        color_mode: ColorMode::default(),
        density: Density::default(),
        high_contrast: false,
        zoom: 1.,
    });
}

impl Theme {
    /// The theme for the element that renders now. It follows the nearest [`crate::DensityExt::density`].
    pub fn current(window: &Window, cx: &App) -> Self {
        let settings = cx.global::<Settings>();
        let dark = match settings.color_mode {
            ColorMode::Light => false,
            ColorMode::Dark => true,
            ColorMode::System => matches!(
                window.appearance(),
                WindowAppearance::Dark | WindowAppearance::VibrantDark
            ),
        };
        let density = scope::values().density.unwrap_or(settings.density);
        Self {
            palette: match (dark, settings.high_contrast) {
                (false, false) => &Palette::LIGHT,
                (true, false) => &Palette::DARK,
                (false, true) => &Palette::HIGH_CONTRAST_LIGHT,
                (true, true) => &Palette::HIGH_CONTRAST_DARK,
            },
            metrics: density.metrics(),
            density,
            dark,
        }
    }

    pub fn color_mode(cx: &App) -> ColorMode {
        cx.global::<Settings>().color_mode
    }

    pub fn set_color_mode(color_mode: ColorMode, cx: &mut App) {
        cx.global_mut::<Settings>().color_mode = color_mode;
        // Only macOS supports this. It keeps the title bar and system dialogs in the same theme.
        cx.set_window_appearance(match color_mode {
            ColorMode::Light => Some(WindowAppearance::Light),
            ColorMode::Dark => Some(WindowAppearance::Dark),
            ColorMode::System => None,
        });
        cx.refresh_windows();
    }

    /// Calls the handler when the color mode changes, for example to store it.
    pub fn on_color_mode_change(
        cx: &mut App,
        mut handler: impl FnMut(ColorMode, &mut App) + 'static,
    ) -> Subscription {
        let mut last = Self::color_mode(cx);
        cx.observe_global::<Settings>(move |cx| {
            let color_mode = Self::color_mode(cx);
            if color_mode != last {
                last = color_mode;
                handler(color_mode, cx);
            }
        })
    }

    /// The density of the application. A [`crate::DensityExt::density`] can change it for a part of a window.
    pub fn density(cx: &App) -> Density {
        cx.global::<Settings>().density
    }

    pub fn set_density(density: Density, cx: &mut App) {
        cx.global_mut::<Settings>().density = density;
        cx.refresh_windows();
    }

    /// Uses the colors with more contrast. gpui does not report the system setting.
    pub fn set_high_contrast(high_contrast: bool, cx: &mut App) {
        cx.global_mut::<Settings>().high_contrast = high_contrast;
        cx.refresh_windows();
    }

    pub fn zoom(cx: &App) -> f32 {
        cx.global::<Settings>().zoom
    }

    /// Scales text and controls. The normal value is 1.
    pub fn set_zoom(zoom: f32, cx: &mut App) {
        cx.global_mut::<Settings>().zoom = zoom;
        cx.refresh_windows();
    }

    /// The size of text that is not in a control. Large text grows with the width of the window.
    pub fn font_size(&self, size: FontSize, window: &Window) -> Rems {
        let width = window.viewport_size().width / window.rem_size() * ROOT_FONT_SIZE;
        let amount = ((width - 320.) / (1200. - 320.)).clamp(0., 1.);
        length(size.small + (size.large - size.small) * amount)
    }

    /// The font size of a control.
    pub(crate) fn control_font_size(&self, size: Size) -> Rems {
        length(match size {
            Size::Sm => self.metrics.font_sm.large,
            Size::Md => self.metrics.font_md.large,
            Size::Lg => self.metrics.font_lg.large,
        })
    }

    pub(crate) fn control_height(&self, size: Size) -> Rems {
        length(match size {
            Size::Sm => self.metrics.control_height_sm,
            Size::Md => self.metrics.control_height_md,
            Size::Lg => self.metrics.control_height_lg,
        })
    }
}

impl Density {
    pub(crate) fn metrics(self) -> &'static Metrics {
        match self {
            Self::Comfortable => &Metrics::COMFORTABLE,
            Self::Compact => &Metrics::COMPACT,
            Self::Dense => &Metrics::DENSE,
        }
    }
}

/// Converts a color of a [`Palette`] for gpui.
pub fn color(token: u32) -> Hsla {
    rgba(token).into()
}

/// Converts a size of [`Metrics`] for gpui. The result follows the zoom.
pub fn length(token: f32) -> Rems {
    rems(token / ROOT_FONT_SIZE)
}

/// Converts a shadow token for gpui.
pub(crate) fn shadow(token: &[Shadow]) -> Vec<BoxShadow> {
    token
        .iter()
        .map(|shadow| BoxShadow {
            color: color(shadow.color),
            offset: point(px(shadow.x), px(shadow.y)),
            // The standard deviation of the blur. On the web, it is half of the blur.
            blur_radius: px(shadow.blur / 2.),
            spread_radius: px(0.),
            inset: false,
        })
        .collect()
}

/// Digits of equal width.
pub(crate) fn tabular_numbers() -> FontFeatures {
    static FEATURES: LazyLock<FontFeatures> =
        LazyLock::new(|| FontFeatures(Arc::new(vec![("tnum".into(), 1)])));
    FEATURES.clone()
}

/// Mixes two colors like the `srgb` color space on the web. 0 is the first color.
///
/// gpui applies an opacity to each shape and not to the group. Text in a transparent box must mix with the canvas
/// to look like it does on the web.
pub(crate) fn mix(from: Hsla, to: Hsla, amount: f32) -> Hsla {
    let (from, to) = (Rgba::from(from), Rgba::from(to));
    let mix = |from: f32, to: f32| from + (to - from) * amount;
    Rgba {
        r: mix(from.r, to.r),
        g: mix(from.g, to.g),
        b: mix(from.b, to.b),
        a: mix(from.a, to.a),
    }
    .into()
}
