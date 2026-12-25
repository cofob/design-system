use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, Bounds, ElementId, Hsla, IntoElement, ParentElement as _,
    PathBuilder, Pixels, RenderOnce, SharedString, Styled as _, Window, canvas, div, ease_in_out,
    point, px, relative,
};

use crate::{
    components::text_flow::TextPart,
    theme::{Theme, color, length},
};

/// The colors of the rainbow and the places where each one starts and ends.
const RAINBOW: [(u32, f32, f32); 7] = [
    (0xFF000090, 0., 0.14),
    (0xFFA50090, 0.18, 0.3),
    (0xFFFF0090, 0.34, 0.46),
    (0x00800090, 0.5, 0.62),
    (0x0000FF90, 0.66, 0.78),
    (0x4C008290, 0.82, 0.82),
    (0x4B008290, 0.82, 1.),
];

/// A word of a title with a line behind it.
#[derive(IntoElement)]
pub struct BlueLine {
    text: SharedString,
    rainbow: bool,
    animate: bool,
}

impl BlueLine {
    pub fn new(text: impl Into<SharedString>) -> Self {
        Self {
            text: text.into(),
            rainbow: false,
            animate: false,
        }
    }

    pub fn rainbow(mut self, rainbow: bool) -> Self {
        self.rainbow = rainbow;
        self
    }

    /// Draws the line when it appears. With reduced motion it does not move.
    pub fn animate(mut self, animate: bool) -> Self {
        self.animate = animate;
        self
    }
}

impl From<BlueLine> for TextPart {
    fn from(line: BlueLine) -> Self {
        Self::element(line.text.clone(), line)
    }
}

/// Paints the part of a round line from `from` to `to`, which go from 0 to 1. The line rises by 6 degrees.
fn paint_slice(bounds: Bounds<Pixels>, from: f32, to: f32, color: Hsla, window: &mut Window) {
    let (width, height) = (f32::from(bounds.size.width), f32::from(bounds.size.height));
    let radius = (height / 2.).min(width / 2.);
    let slope = 6_f32.to_radians().tan();
    let half = |x: f32| {
        let outside = (radius - x).max(x - (width - radius)).max(0.);
        (radius * radius - outside * outside).max(0.).sqrt()
    };
    let place = |x: f32, side: f32| {
        let middle = height / 2. - (x - width / 2.) * slope;
        bounds.origin + point(px(x), px(middle + side * half(x)))
    };
    let (start, end) = (from * width, to * width);
    let steps = ((end - start).ceil() as usize).max(1);
    let x = |step: usize| start + (end - start) * step as f32 / steps as f32;
    let mut path = PathBuilder::fill();
    path.move_to(place(start, -1.));
    for step in 1..=steps {
        path.line_to(place(x(step), -1.));
    }
    for step in (0..=steps).rev() {
        path.line_to(place(x(step), 1.));
    }
    path.close();
    if let Ok(path) = path.build() {
        window.paint_path(path, color);
    }
}

fn paint(bounds: Bounds<Pixels>, rainbow: bool, marker: Hsla, window: &mut Window) {
    if !rainbow {
        paint_slice(bounds, 0., 1., marker, window);
        return;
    }
    for (index, (token, _, end)) in RAINBOW.iter().enumerate() {
        let start = if index == 0 { 0. } else { RAINBOW[index - 1].2 };
        // The colors meet in the middle of the space between them.
        let start = if index == 0 {
            0.
        } else {
            (start + RAINBOW[index].1) / 2.
        };
        let end = RAINBOW
            .get(index + 1)
            .map_or(1., |next| (end + next.1) / 2.);
        if end > start {
            paint_slice(bounds, start, end, color(*token), window);
        }
    }
}

impl RenderOnce for BlueLine {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let marker = color(Theme::current(window, cx).palette.marker);
        let font_size = window.text_style().font_size.to_pixels(window.rem_size());
        let rainbow = self.rainbow;
        let line = canvas(
            |_, _, _| {},
            move |bounds, _, window, _| paint(bounds, rainbow, marker, window),
        )
        .absolute()
        .right_0()
        .h_full();
        let line = if self.animate {
            line.with_animation(
                (ElementId::from(self.text.clone()), "line"),
                Animation::new(Duration::from_millis(750)).with_easing(ease_in_out),
                |line, progress| line.w(relative(0.25 + 0.75 * progress)),
            )
            .into_any_element()
        } else {
            line.w_full().into_any_element()
        };
        div()
            .relative()
            .flex_none()
            .whitespace_nowrap()
            .mr(length(4.))
            .child(
                div()
                    .absolute()
                    .right(-length(4.))
                    .bottom((font_size * 0.08).max(px(2.)))
                    .w(relative(0.75))
                    .max_w(length(288.))
                    .h(relative(0.5))
                    .child(line),
            )
            .child(div().relative().child(self.text))
    }
}
