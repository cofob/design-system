use std::sync::Arc;

use gpui::{
    AnyElement, App, Bounds, ElementId, Font, FontWeight, Hsla, ImageSource,
    InteractiveElement as _, IntoElement, ParentElement as _, Path, PathBuilder, Pixels, Point,
    RenderImage, RenderOnce, Role, ShapedLine, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledImage as _, TextRun, Window, canvas, div, fill, img, point,
    prelude::FluentBuilder as _, px, size,
};

use crate::{
    components::{
        animated_sticker::sticker_side,
        picture::{load, turned, turned_side},
        tone::Tone,
    },
    theme::{Theme, color, length, shadow},
    tokens::{FONT_WEIGHT_SEMIBOLD, SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

enum Content {
    Text(SharedString),
    Image(ImageSource, SharedString),
}

/// A short text or an image that is a little turned.
#[derive(IntoElement)]
pub struct Sticker {
    id: ElementId,
    content: Content,
    tone: Tone,
    rotation: f32,
}

impl Sticker {
    #[track_caller]
    pub fn new(text: impl Into<SharedString>) -> Self {
        Self::with(Content::Text(text.into()))
    }

    /// `alt` describes the image for screen readers. An empty text hides it from them.
    #[track_caller]
    pub fn image(image: impl Into<ImageSource>, alt: impl Into<SharedString>) -> Self {
        Self::with(Content::Image(image.into(), alt.into()))
    }

    #[track_caller]
    fn with(content: Content) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            content,
            tone: Tone::Accent,
            rotation: -3.,
        }
    }

    /// The default is the place in the source code. Set it for stickers that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// The default is [`Tone::Accent`].
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// From -6 to 6 degrees. The default is -3.
    pub fn rotation(mut self, degrees: f32) -> Self {
        self.rotation = degrees.clamp(-6., 6.);
        self
    }
}

/// A rectangle with round corners, turned around its center.
fn turned_box(
    mut path: PathBuilder,
    bounds: Bounds<Pixels>,
    radius: Pixels,
    degrees: f32,
) -> Option<Path> {
    let (x, y) = (bounds.size.width / 2., bounds.size.height / 2.);
    let radii = point(radius, radius);
    path.move_to(point(-x + radius, -y));
    path.line_to(point(x - radius, -y));
    path.arc_to(radii, px(0.), false, true, point(x, -y + radius));
    path.line_to(point(x, y - radius));
    path.arc_to(radii, px(0.), false, true, point(x - radius, y));
    path.line_to(point(-x + radius, y));
    path.arc_to(radii, px(0.), false, true, point(-x, y - radius));
    path.line_to(point(-x, -y + radius));
    path.arc_to(radii, px(0.), false, true, point(-x + radius, -y));
    path.close();
    path.rotate(degrees);
    path.translate(bounds.center());
    path.build().ok()
}

/// Draws the letters on a turned line. gpui cannot turn a letter, but this is not visible for a few degrees.
fn paint_turned(
    line: &ShapedLine,
    center: Point<Pixels>,
    degrees: f32,
    color: Hsla,
    window: &mut Window,
) {
    let (sin, cos) = degrees.to_radians().sin_cos();
    let baseline = (line.ascent - line.descent.abs()) / 2.;
    for run in &line.runs {
        for glyph in run.glyphs.iter() {
            let (x, y) = (
                glyph.position.x - line.width / 2.,
                glyph.position.y + baseline,
            );
            let origin = center + point(x * cos - y * sin, x * sin + y * cos);
            let painted = if glyph.is_emoji {
                window.paint_emoji(origin, run.font_id, glyph.id, line.font_size)
            } else {
                window.paint_glyph(origin, run.font_id, glyph.id, line.font_size, color)
            };
            // A letter that the font cannot draw stays empty.
            painted.ok();
        }
    }
}

/// The picture that is ready, and what it was made from.
type Turned = Option<(gpui::ImageId, u32, Arc<RenderImage>)>;

impl Sticker {
    fn text(&self, text: SharedString, theme: &Theme, window: &mut Window) -> AnyElement {
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (text_color, surface, border) = match self.tone {
            Tone::Neutral => (palette.text, palette.surface_muted, palette.border),
            Tone::Accent | Tone::Info => (palette.accent, palette.accent_soft, palette.info_border),
            Tone::Success => (
                palette.success,
                palette.success_surface,
                palette.success_border,
            ),
            Tone::Warning => (
                palette.warning,
                palette.warning_surface,
                palette.warning_border,
            ),
            Tone::Danger => (
                palette.danger,
                palette.danger_surface,
                palette.danger_border,
            ),
        };
        let (text_color, surface, border) = (color(text_color), color(surface), color(border));
        let rem = window.rem_size();
        let font_size = theme.font_size(metrics.font_sm, window).to_pixels(rem);
        let run = TextRun {
            len: text.len(),
            font: Font {
                weight: FontWeight(FONT_WEIGHT_SEMIBOLD),
                ..window.text_style().font()
            },
            color: text_color,
            background_color: None,
            underline: None,
            strikethrough: None,
        };
        let line = window.text_system().shape_line(
            text.replace('\n', " ").into(),
            font_size,
            &[run],
            None,
        );
        let border_width = px(1.);
        let box_size = size(
            (line.width + length(2. * metrics.space_2).to_pixels(rem) + border_width * 2.).ceil(),
            (font_size * metrics.line_height_normal
                + length(2. * metrics.space_1).to_pixels(rem)
                + border_width * 2.)
                .ceil(),
        );
        let radius = length(metrics.radius_md).to_pixels(rem);
        let rotation = self.rotation;
        div()
            .id(self.id.clone())
            .role(Role::Label)
            .aria_value(text)
            .flex_none()
            .w(box_size.width)
            .h(box_size.height)
            .rounded(radius)
            .shadow(shadow(if theme.dark {
                SHADOW_XS_DARK
            } else {
                SHADOW_XS_LIGHT
            }))
            .child(
                canvas(
                    |_, _, _| {},
                    move |bounds, (), window, _| {
                        if rotation == 0. {
                            window.paint_quad(
                                fill(bounds, surface)
                                    .corner_radii(radius)
                                    .border_widths(border_width)
                                    .border_color(border),
                            );
                        } else {
                            let line = bounds.inset(border_width / 2.);
                            for (path, color) in [
                                (PathBuilder::fill(), surface),
                                (PathBuilder::stroke(border_width), border),
                            ] {
                                let radius = radius - border_width / 2.;
                                if let Some(path) = turned_box(path, line, radius, rotation) {
                                    window.paint_path(path, color);
                                }
                            }
                        }
                        paint_turned(&line, bounds.center(), rotation, text_color, window);
                    },
                )
                .size_full(),
            )
            .into_any_element()
    }

    fn picture(
        &self,
        source: &ImageSource,
        alt: SharedString,
        theme: &Theme,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let metrics = theme.metrics;
        let side = sticker_side(theme, window);
        let state = window.use_keyed_state((self.id.clone(), "turned"), cx, |_, _| Turned::None);
        let scale = window.scale_factor();
        let pixels = length(side).to_pixels(window.rem_size()) * scale;
        let radius = length(metrics.radius_md).to_pixels(window.rem_size()) * scale;
        let turned = load(source, window, cx).and_then(|image| {
            let key = (
                image.id,
                f32::from(pixels).to_bits() ^ self.rotation.to_bits(),
            );
            let ready = state.read(cx).as_ref();
            if let Some((id, shape, ready)) = ready
                && (*id, *shape) == key
            {
                return Some(ready.clone());
            }
            let turned = turned(&image, pixels.into(), radius.into(), self.rotation, cx)?;
            let old = state.update(cx, |state, _| state.replace((key.0, key.1, turned.clone())));
            if let Some((_, _, old)) = old {
                cx.drop_image(old, None);
            }
            Some(turned)
        });
        let outer = turned_side(side, self.rotation);
        let outside = length((side - outer) / 2.);
        div()
            .id(self.id.clone())
            .when(!alt.is_empty(), |this| {
                this.role(Role::Image).aria_label(alt)
            })
            .relative()
            .flex_none()
            .size(length(side))
            .rounded(length(metrics.radius_md))
            .children(turned.map(|image| {
                img(ImageSource::Render(image))
                    .absolute()
                    .left(outside)
                    .top(outside)
                    .size(length(outer))
                    .object_fit(gpui::ObjectFit::Fill)
            }))
            .into_any_element()
    }
}

impl RenderOnce for Sticker {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        match &self.content {
            Content::Text(text) => self.text(text.clone(), &theme, window),
            Content::Image(source, alt) => self.picture(source, alt.clone(), &theme, window, cx),
        }
    }
}
