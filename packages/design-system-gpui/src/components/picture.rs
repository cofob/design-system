//! Pictures of stickers and emoji: single frames, pictures in one color, and turned pictures.

use std::{
    collections::{HashMap, hash_map::Entry},
    sync::Arc,
    time::Duration,
};

use gpui::{
    App, Context, ElementId, Hsla, Image, ImageAssetLoader, ImageFormat, ImageSource,
    InteractiveElement as _, IntoElement, ObjectFit, RenderImage, RenderOnce, Rgba, Styled as _,
    StyledImage as _, Task, Window, div, img,
};

/// The picture, or nothing before it is loaded and when it cannot be loaded.
pub(crate) fn load(
    source: &ImageSource,
    window: &mut Window,
    cx: &mut App,
) -> Option<Arc<RenderImage>> {
    match source {
        ImageSource::Resource(resource) => window.use_asset::<ImageAssetLoader>(resource, cx)?.ok(),
        ImageSource::Render(image) => Some(image.clone()),
        ImageSource::Image(image) => image.clone().use_render_image(window, cx),
        ImageSource::Custom(load) => load(window, cx)?.ok(),
    }
}

/// A picture from pixels with the bytes red, green, blue, and alpha.
fn picture(width: usize, height: usize, pixels: &[u8], cx: &App) -> Option<Arc<RenderImage>> {
    let mut bytes = format!(
        "P7\nWIDTH {width}\nHEIGHT {height}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n"
    )
    .into_bytes();
    bytes.extend_from_slice(pixels);
    Image::from_bytes(ImageFormat::Pnm, bytes)
        .to_image_data(cx.svg_renderer())
        .ok()
}

/// The size and the pixels of a frame. gpui keeps blue first.
fn frame(image: &RenderImage, index: usize) -> Option<(usize, usize, &[u8])> {
    let size = image.size(index);
    let (width, height) = (size.width.0 as usize, size.height.0 as usize);
    let pixels = image.as_bytes(index)?;
    (width > 0 && height > 0 && pixels.len() == width * height * 4)
        .then_some((width, height, pixels))
}

/// One frame. With a color, only its shape stays.
fn single(
    image: &RenderImage,
    index: usize,
    color: Option<Hsla>,
    cx: &App,
) -> Option<Arc<RenderImage>> {
    let (width, height, source) = frame(image, index)?;
    let color = color.map(Rgba::from);
    let byte = |value: f32| (value * 255.).round() as u8;
    let pixels: Vec<u8> = source
        .as_chunks::<4>()
        .0
        .iter()
        .flat_map(|pixel| match color {
            Some(color) => [
                byte(color.r),
                byte(color.g),
                byte(color.b),
                byte(color.a * f32::from(pixel[3]) / 255.),
            ],
            None => [pixel[2], pixel[1], pixel[0], pixel[3]],
        })
        .collect();
    picture(width, height, &pixels, cx)
}

/// The first frame in a square with round corners, turned clockwise. The result is a square with the side
/// [`turned_side`]. Sizes are pixels of the screen.
pub(crate) fn turned(
    image: &RenderImage,
    side: f32,
    radius: f32,
    degrees: f32,
    cx: &App,
) -> Option<Arc<RenderImage>> {
    let (width, height, source) = frame(image, 0)?;
    let result = turned_side(side, degrees).ceil() as usize;
    let (sin, cos) = degrees.to_radians().sin_cos();
    // The whole picture is in the square.
    let scale = side / width.max(height) as f32;
    let at = |x: isize, y: isize| -> [f32; 4] {
        let inside = x >= 0 && y >= 0 && (x as usize) < width && (y as usize) < height;
        if !inside {
            return [0.; 4];
        }
        let start = (y as usize * width + x as usize) * 4;
        let alpha = f32::from(source[start + 3]);
        [2, 1, 0]
            .map(|channel| f32::from(source[start + channel]) * alpha / 255.)
            .into_iter()
            .chain([alpha])
            .collect::<Vec<_>>()
            .try_into()
            .expect("four values")
    };
    let mut pixels = Vec::with_capacity(result * result * 4);
    for row in 0..result {
        for column in 0..result {
            let x = column as f32 + 0.5 - result as f32 / 2.;
            let y = row as f32 + 0.5 - result as f32 / 2.;
            // The place in the square before the turn.
            let (x, y) = (x * cos + y * sin, y * cos - x * sin);
            let corner = side / 2. - radius;
            let (dx, dy) = ((x.abs() - corner).max(0.), (y.abs() - corner).max(0.));
            let edge = (radius - dx.hypot(dy) + 0.5).clamp(0., 1.);
            let (x, y) = (
                x / scale + width as f32 / 2. - 0.5,
                y / scale + height as f32 / 2. - 0.5,
            );
            let (left, top) = (x.floor(), y.floor());
            let (right_part, bottom_part) = (x - left, y - top);
            let (left, top) = (left as isize, top as isize);
            let mut sum = [0.; 4];
            for (x, y, part) in [
                (left, top, (1. - right_part) * (1. - bottom_part)),
                (left + 1, top, right_part * (1. - bottom_part)),
                (left, top + 1, (1. - right_part) * bottom_part),
                (left + 1, top + 1, right_part * bottom_part),
            ] {
                for (sum, value) in sum.iter_mut().zip(at(x, y)) {
                    *sum += value * part;
                }
            }
            let alpha = sum[3];
            let channel = |value: f32| {
                if alpha > 0. {
                    (value * 255. / alpha).round().min(255.) as u8
                } else {
                    0
                }
            };
            pixels.extend([
                channel(sum[0]),
                channel(sum[1]),
                channel(sum[2]),
                (alpha * edge).round() as u8,
            ]);
        }
    }
    picture(result, result, &pixels, cx)
}

/// The side of the square around a turned square.
pub(crate) fn turned_side(side: f32, degrees: f32) -> f32 {
    let (sin, cos) = degrees.to_radians().sin_cos();
    side * (sin.abs() + cos.abs())
}

/// Shows a picture in its whole place.
#[derive(IntoElement)]
pub(crate) struct Picture {
    pub(crate) id: ElementId,
    pub(crate) source: ImageSource,
    /// The picture has only this color.
    pub(crate) color: Option<Hsla>,
    /// An animation runs. Otherwise its first frame stays.
    pub(crate) playing: bool,
}

/// The frames of a picture that gpui cannot draw itself.
#[derive(Default)]
struct Frames {
    source: Option<Arc<RenderImage>>,
    color: Option<Hsla>,
    ready: HashMap<usize, Arc<RenderImage>>,
    index: usize,
    running: Option<Task<()>>,
}

impl Frames {
    fn clear(&mut self, cx: &mut App) {
        for (_, image) in self.ready.drain() {
            cx.drop_image(image, None);
        }
    }

    fn show(
        &mut self,
        source: &Arc<RenderImage>,
        color: Option<Hsla>,
        playing: bool,
        cx: &mut Context<Self>,
    ) -> Option<Arc<RenderImage>> {
        let same = self
            .source
            .as_ref()
            .is_some_and(|image| image.id == source.id);
        if !same || self.color != color {
            self.clear(cx);
            self.color = color;
        }
        if !same {
            self.source = Some(source.clone());
            self.index = 0;
            self.running = None;
        }
        if !playing || source.frame_count() < 2 {
            self.index = 0;
            self.running = None;
        } else if self.running.is_none() {
            let source = source.clone();
            self.running = Some(cx.spawn(async move |this, cx| {
                let mut index = 0;
                loop {
                    let delay = Duration::from(source.delay(index)).max(Duration::from_millis(10));
                    cx.background_executor().timer(delay).await;
                    index = (index + 1) % source.frame_count();
                    let next = this.update(cx, |this, cx| {
                        this.index = index;
                        cx.notify();
                    });
                    if next.is_err() {
                        return;
                    }
                }
            }));
        }
        let index = self.index;
        Some(match self.ready.entry(index) {
            Entry::Occupied(image) => image.get().clone(),
            Entry::Vacant(place) => place.insert(single(source, index, color, cx)?).clone(),
        })
    }
}

impl RenderOnce for Picture {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let Some(image) = load(&self.source, window, cx) else {
            return div().size_full().into_any_element();
        };
        let playing = self.playing && !cx.reduce_motion();
        let shown = if self.color.is_none() && (playing || image.frame_count() < 2) {
            Some(image)
        } else {
            let frames = window.use_keyed_state((self.id.clone(), "frames"), cx, |_, cx| {
                cx.on_release(|frames: &mut Frames, cx| frames.clear(cx))
                    .detach();
                Frames::default()
            });
            frames.update(cx, |frames, cx| {
                frames.show(&image, self.color, playing, cx)
            })
        };
        match shown {
            Some(image) => img(ImageSource::Render(image))
                .id(self.id)
                .size_full()
                .object_fit(ObjectFit::Contain)
                .into_any_element(),
            None => div().size_full().into_any_element(),
        }
    }
}

#[cfg(test)]
mod tests {
    use std::{sync::Arc, time::Duration};

    use gpui::{AppContext as _, Image, ImageFormat, TestAppContext};

    use super::Frames;

    /// A black and a white frame with one pixel, 50 milliseconds each.
    const ANIMATION: &[u8] = b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff\
        \x21\xf9\x04\x00\x05\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\
        \x21\xf9\x04\x00\x05\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x4c\x01\x00\x3b";

    #[gpui_kit::test]
    fn frames_change_only_while_playing(cx: &mut TestAppContext) {
        let source = cx.update(|cx| {
            Image::from_bytes(ImageFormat::Gif, ANIMATION.to_vec())
                .to_image_data(cx.svg_renderer())
                .unwrap()
        });
        let frames = cx.new(|_| Frames::default());
        let shown = |playing: bool, cx: &mut TestAppContext| {
            frames.update(cx, |frames, cx| {
                let image: Arc<_> = frames
                    .show(&source, Some(gpui::red()), playing, cx)
                    .unwrap();
                assert_eq!(image.as_bytes(0).unwrap(), [0, 0, 255, 255]);
                frames.index
            })
        };
        assert_eq!(shown(true, cx), 0);
        for expected in [1, 0, 1] {
            cx.executor().advance_clock(Duration::from_millis(50));
            cx.run_until_parked();
            assert_eq!(shown(true, cx), expected);
        }
        assert_eq!(shown(false, cx), 0);
        cx.executor().advance_clock(Duration::from_millis(50));
        cx.run_until_parked();
        assert_eq!(shown(false, cx), 0);
    }
}
