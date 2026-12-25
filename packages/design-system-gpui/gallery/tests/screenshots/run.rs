use std::path::Path;

use cofob_design_system::{ColorMode, Density, Theme, length, open_window};
use cofob_design_system_gallery::{PAGES, Page};
use gpui::{
    AnyView, AppContext as _, Context, HeadlessAppContext, IntoElement, ParentElement as _, Render,
    Styled as _, Window, WindowBounds, WindowOptions, div, px, size,
};
use gpui_kit::{platform, test::TestWindowExt as _};
use image::{
    RgbaImage,
    codecs::png::{CompressionType, FilterType, PngEncoder},
};

const WIDTH: f32 = 640.;
const HEIGHT: f32 = 3600.;

/// Keys that open something on a page.
const OPEN: &[(&str, &[&str])] = &[
    ("color-field", &["tab", "space", "right"]),
    ("combobox", &["tab", "tab", "tab", "tab", "down", "down"]),
    (
        "date-field",
        &["tab", "tab", "tab", "tab", "space", "right"],
    ),
    ("listbox", &["tab"]),
    ("select", &["tab", "tab", "tab", "space", "down"]),
];

struct Frame(AnyView);

impl Render for Frame {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().w_full().p(length(24.)).child(self.0.clone())
    }
}

pub fn run() {
    let update = std::env::var_os("UPDATE_SCREENSHOTS").is_some();
    // A larger scale is only for looking at the images.
    let scale = std::env::var("SCREENSHOT_SCALE").map_or(1., |scale| scale.parse().unwrap());
    assert!(!update || scale == 1., "stored images have a scale of 1");
    let baselines = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/screenshots");
    let output = Path::new(env!("CARGO_TARGET_TMPDIR"));
    let mut failures = Vec::new();
    // `SCREENSHOT_PAGES=button,text` renders only these pages.
    let only = std::env::var("SCREENSHOT_PAGES").unwrap_or_default();
    for page in PAGES {
        if !only.is_empty() && !only.split(',').any(|id| id == page.id) {
            continue;
        }
        let mut pictures = vec![
            ("light", ColorMode::Light, Density::Compact, &[][..]),
            ("dark", ColorMode::Dark, Density::Compact, &[]),
        ];
        if page.sizes {
            pictures.push(("comfortable", ColorMode::Light, Density::Comfortable, &[]));
            pictures.push(("dense", ColorMode::Light, Density::Dense, &[]));
        }
        if let Some((_, keys)) = OPEN.iter().find(|(id, _)| *id == page.id) {
            pictures.push(("open-light", ColorMode::Light, Density::Compact, keys));
            pictures.push(("open-dark", ColorMode::Dark, Density::Compact, keys));
        }
        for (name, color_mode, density, keys) in pictures {
            let name = format!("{}.{name}.png", page.id);
            let actual = capture(page, color_mode, density, keys, scale);
            let baseline = baselines.join(&name);
            if update {
                save(&actual, &baseline);
                continue;
            }
            save(&actual, &output.join(&name));
            if cfg!(target_os = "linux")
                && scale == 1.
                && let Err(difference) = compare(&baseline, &actual)
            {
                failures.push(format!("{name}: {difference}"));
            }
        }
    }
    assert!(
        failures.is_empty(),
        "The new images are in {}.\n{}",
        output.display(),
        failures.join("\n")
    );
    println!("screenshots: ok");
}

fn capture(
    page: &'static Page,
    color_mode: ColorMode,
    density: Density,
    keys: &[&str],
    scale: f32,
) -> RgbaImage {
    let mut cx = HeadlessAppContext::with_platform(
        platform::current_platform(true).text_system(),
        std::sync::Arc::new(()),
        platform::current_headless_renderer,
    );
    cx.update(|cx| {
        cofob_design_system::init(cx);
        Theme::set_color_mode(color_mode, cx);
        Theme::set_density(density, cx);
        // Spinners stand still.
        cx.set_reduce_motion(true);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(gpui::Bounds {
                origin: Default::default(),
                size: size(px(WIDTH), px(HEIGHT)),
            })),
            focus: false,
            show: false,
            ..Default::default()
        };
        open_window(options, cx, move |window, cx| {
            let view = (page.open)(window, cx);
            cx.new(|_| Frame(view))
        })
        .detach();
    });
    cx.run_until_parked();
    let window = cx.update(|cx| cx.windows()[0]);
    cx.simulate_window_scale_factor_change(window, scale);
    // Some layouts measure their width in one frame and use it in the next one.
    let settle = |cx: &mut HeadlessAppContext| {
        for _ in 0..4 {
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
        for key in keys {
            cx.update_window(window, |_, window, cx| window.press(key, cx))
                .unwrap();
            settle(&mut cx);
        }
    }
    trim(cx.capture_screenshot(window).unwrap(), scale)
}

fn save(image: &RgbaImage, path: &Path) {
    let file = std::io::BufWriter::new(std::fs::File::create(path).unwrap());
    // The background is opaque, so the images need no alpha channel.
    image::DynamicImage::from(image.clone())
        .into_rgb8()
        .write_with_encoder(PngEncoder::new_with_quality(
            file,
            CompressionType::Best,
            FilterType::Adaptive,
        ))
        .unwrap();
}

/// Removes the empty rows at the bottom, except for the padding of the frame.
fn trim(image: RgbaImage, scale: f32) -> RgbaImage {
    let background = *image.get_pixel(0, 0);
    let last = (0..image.height())
        .rev()
        .find(|y| (0..image.width()).any(|x| *image.get_pixel(x, *y) != background))
        .unwrap_or(0);
    let height = (last + 1 + (24. * scale) as u32).min(image.height());
    image::imageops::crop_imm(&image, 0, 0, image.width(), height).to_image()
}

fn compare(baseline: &Path, actual: &RgbaImage) -> Result<(), String> {
    let expected = image::open(baseline)
        .map_err(|error| error.to_string())?
        .into_rgba8();
    if expected.dimensions() != actual.dimensions() {
        return Err(format!(
            "size {:?}, expected {:?}",
            actual.dimensions(),
            expected.dimensions()
        ));
    }
    let different = expected
        .pixels()
        .zip(actual.pixels())
        .filter(|(expected, actual)| {
            expected
                .0
                .iter()
                .zip(actual.0)
                .any(|(expected, actual)| expected.abs_diff(actual) > 8)
        })
        .count();
    if different > 0 {
        return Err(format!("{different} pixels differ"));
    }
    Ok(())
}
