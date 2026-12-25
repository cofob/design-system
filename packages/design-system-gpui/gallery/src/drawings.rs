//! Small pictures for the examples. The gallery loads nothing from the network.

use std::sync::Arc;

use cofob_design_system::AnimatedStickerModel;
use gpui::{App, Global, Image, ImageSource, RenderImage};
use image::{Delay, Frame, RgbaImage};

use crate::example::drawing;

/// A square face of a fox.
pub fn fox() -> Arc<Image> {
    drawing(
        r##"viewBox="0 0 48 48" width="192" height="192"><rect width="48" height="48" fill="#1e3a5f"/><path fill="#ea580c" d="M8 6l10 8h12l10-8v20L24 44 8 26z"/><path fill="#fff" d="M8 26l10 2 6 8 6-8 10-2-16 18z"/><circle cx="18" cy="22" r="2"/><circle cx="30" cy="22" r="2"/><circle cx="24" cy="36" r="2.5"/>"##,
    )
}

pub fn heart() -> Arc<Image> {
    heart_frame(1.)
}

/// A mouse. The shift moves its ears.
fn mouse_frame(shift: f32) -> Arc<Image> {
    let (left, right) = (2. + shift, 6. - shift);
    drawing(&format!(
        r##"viewBox="0 0 8 8" width="192" height="192"><circle cx="{left}" cy="2" r="1.5" fill="#ffc0cb"/><circle cx="{right}" cy="2" r="1.5" fill="#ffc0cb"/><path fill="#808080" d="M1 8V5l3-3 3 3v3"/>"##
    ))
}

/// A heart. The scale makes it larger.
fn heart_frame(scale: f32) -> Arc<Image> {
    let move_by = 12. * (1. - scale);
    drawing(&format!(
        r##"viewBox="0 0 24 24" width="100" height="100"><path transform="translate({move_by} {move_by}) scale({scale})" fill="#dc2626" d="{HEART}"/>"##
    ))
}

const HEART: &str = "M12 21C5 15.500 2 12 2 8.200 2 5.300 4.200 3 7 3c2 0 3.800 1 5 3 1.200-2 3-3 5-3 2.800 0 5 2.300 5 5.200 0 3.800-3 7.300-10 12.800z";

struct Animations {
    mouse: AnimatedStickerModel,
    heart: AnimatedStickerModel,
}

impl Global for Animations {}

/// An animation that moves there and back.
fn animation(draw: fn(f32) -> Arc<Image>, cx: &App) -> AnimatedStickerModel {
    const FRAMES: u8 = 24;
    let frames: Vec<Frame> = (0..FRAMES)
        .map(|index| {
            let turn = f32::from(index) / f32::from(FRAMES) * std::f32::consts::TAU;
            let image = draw((1. - turn.cos()) / 2.)
                .to_image_data(cx.svg_renderer())
                .expect("the drawing is valid");
            let size = image.size(0).map(|side| side.0.unsigned_abs());
            let pixels = image.as_bytes(0).expect("one frame").to_vec();
            let pixels =
                RgbaImage::from_raw(size.width, size.height, pixels).expect("all of the pixels");
            Frame::from_parts(pixels, 0, 0, Delay::from_numer_denom_ms(50, 1))
        })
        .collect();
    let frames = Arc::new(RenderImage::new(frames));
    AnimatedStickerModel::new(ImageSource::Render(frames)).first_frame(draw(0.))
}

fn animations(cx: &mut App) -> &Animations {
    if !cx.has_global::<Animations>() {
        let animations = Animations {
            mouse: animation(mouse_frame, cx),
            heart: animation(|part| heart_frame(1. - part * 0.15), cx),
        };
        cx.set_global(animations);
    }
    cx.global()
}

pub fn mouse(cx: &mut App) -> AnimatedStickerModel {
    animations(cx).mouse.clone()
}

pub fn beating_heart(cx: &mut App) -> AnimatedStickerModel {
    animations(cx).heart.clone()
}

/// A map with two roads.
pub fn map() -> Arc<Image> {
    drawing(
        r##"viewBox="0 0 16 8" width="640" height="320"><path fill="#d9f99d" d="M0 0h16v8H0"/><path stroke="#fff" fill="none" d="M0 6 9 3l7 1M7 0l2 8"/>"##,
    )
}

/// A ridge at sunset.
pub fn ridge() -> Arc<Image> {
    landscape("#fdba74", "#475569", "m0 9 7-7 9 7")
}

/// A lake between two hills.
pub fn lake() -> Arc<Image> {
    landscape("#7dd3fc", "#166534", "m0 9 5-5 4 3 3-3 4 5")
}

/// Green trees.
pub fn trees() -> Arc<Image> {
    landscape("#bbf7d0", "#15803d", "m1 9 3-7 3 7 2-5 3 5 2-6 2 6")
}

fn landscape(sky: &str, ground: &str, path: &str) -> Arc<Image> {
    drawing(&format!(
        r##"viewBox="0 0 16 9" width="1280" height="720"><path fill="{sky}" d="M0 0h16v9H0"/><path fill="{ground}" d="{path}"/>"##
    ))
}
