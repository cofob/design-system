use std::{fs, io::Cursor, path::Path, sync::Arc};

use cofob_design_system::open_window;
use gpui::{AppContext as _, Bounds, HeadlessAppContext, WindowBounds, WindowOptions, px, size};
use gpui_kit::{platform, test::TestWindowExt as _};
use image::RgbaImage;
use jiff::tz::TimeZone;
use workspace::{Main, Mode, Options, Workspace};

const PAGE: &str = "/notes?note=new-station";

pub fn run() {
    let update = std::env::var_os("UPDATE_PICTURES").is_some();
    let stored = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/pictures");
    for (name, color_mode) in [("light.png", Mode::Light), ("dark.png", Mode::Dark)] {
        let picture = capture((1360., 860.), color_mode, PAGE, &[], 1.);
        if update {
            let mut png = Vec::new();
            encode(&picture, &mut png);
            let png = oxipng::optimize_from_memory(&png, &oxipng::Options::max_compression());
            fs::write(stored.join(name), png.unwrap()).unwrap();
            continue;
        }
        let mut png = Vec::new();
        encode(&picture, &mut png);
        fs::write(Path::new(env!("CARGO_TARGET_TMPDIR")).join(name), png).unwrap();
        if cfg!(target_os = "linux") {
            let expected = image::open(stored.join(name)).unwrap().into_rgba8();
            assert_eq!(expected.dimensions(), picture.dimensions(), "{name}");
            let pixels = expected.iter().zip(picture.iter());
            let different = pixels
                .filter(|(left, right)| left.abs_diff(**right) > 8)
                .count();
            assert_eq!(
                different,
                0,
                "{name} is different, see {}",
                env!("CARGO_TARGET_TMPDIR")
            );
        }
    }
    println!("pictures: ok");
}

pub fn capture(
    (width, height): (f32, f32),
    color_mode: Mode,
    address: &str,
    keys: &[&str],
    scale: f32,
) -> RgbaImage {
    let mut cx = HeadlessAppContext::with_platform(
        platform::current_platform(true).text_system(),
        Arc::new(()),
        platform::current_headless_renderer,
    );
    cx.update(|cx| {
        cofob_design_system::init(cx);
        let options = Options {
            now: "2026-07-20T09:41:00Z".parse().ok(),
            time_zone: TimeZone::UTC,
            folder: None,
            devices: false,
        };
        workspace::init(options, cx);
        Workspace::change(cx, |workspace, _| workspace.data.welcomed = true);
        Workspace::change_settings(cx, |settings| settings.color_mode = color_mode);
        workspace::open(address, cx);
        cx.set_reduce_motion(true);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(Bounds {
                origin: Default::default(),
                size: size(px(width), px(height)),
            })),
            focus: false,
            show: false,
            ..Default::default()
        };
        open_window(options, cx, |window, cx| cx.new(|cx| Main::new(window, cx))).detach();
    });
    cx.run_until_parked();
    let window = cx.update(|cx| cx.windows()[0]);
    cx.simulate_window_scale_factor_change(window, scale);
    // Some layouts measure their size in one frame and use it in the next one.
    let settle = |cx: &mut HeadlessAppContext| {
        for _ in 0..5 {
            cx.update_window(window, |_, window, cx| {
                window.render_frame(cx);
                window.simulate_next_frame(cx);
            })
            .unwrap();
            cx.run_until_parked();
        }
    };
    settle(&mut cx);
    if !keys.is_empty() {
        cx.update_window(window, |_, window, _| window.activate_window())
            .unwrap();
    }
    for key in keys {
        cx.update_window(window, |_, window, cx| window.press(key, cx))
            .unwrap();
        settle(&mut cx);
    }
    cx.capture_screenshot(window).unwrap()
}

/// The background is opaque, so the picture needs no alpha channel.
pub fn encode(picture: &RgbaImage, png: &mut Vec<u8>) {
    image::DynamicImage::from(picture.clone())
        .into_rgb8()
        .write_to(&mut Cursor::new(png), image::ImageFormat::Png)
        .unwrap();
}
