use std::path::Path;

use cofob_design_system::{ColorMode, Density, Theme, length, open_window};
use cofob_design_system_gallery::{Gallery, PAGES, Place};
use gpui::{
    AnyView, App, AppContext as _, Context, HeadlessAppContext, IntoElement, ParentElement as _,
    Render, Styled as _, Window, WindowBounds, WindowOptions, div, px, size,
};
use gpui_kit::{platform, test::TestWindowExt as _};
use image::RgbaImage;

const WIDTH: f32 = 640.;
/// A window that is wide enough for the links of a sidebar and a navbar.
const WIDE: f32 = 800.;
const HEIGHT: f32 = 5800.;

/// Pages whose layer covers the window. Their open image has the height of a small window.
const LAYERS: &[&str] = &[
    "command-palette",
    "confirm-dialog",
    "dialog",
    "drawer",
    "lightbox",
    "rich-text-editor",
    "sidebar",
    "toast-provider",
];
const LAYER_HEIGHT: f32 = 480.;

/// Pages that look different in a wide window.
const WIDE_PAGES: &[&str] = &["app-shell", "navbar", "sidebar"];

/// Keys that open something on a page.
const OPEN: &[(&str, &[&str])] = &[
    ("color-field", &["tab", "space", "right"]),
    ("combobox", &["tab", "tab", "tab", "tab", "down", "down"]),
    (
        "date-field",
        &["tab", "tab", "tab", "tab", "space", "right"],
    ),
    ("command-palette", &["tab", "tab", "enter"]),
    (
        "toast-provider",
        &["tab", "tab", "enter", "tab", "tab", "enter"],
    ),
    ("tooltip", &["tab"]),
    (
        "rich-text-editor",
        &["tab", "tab", "a", "ctrl-a", "ctrl-b", "ctrl-k"],
    ),
    ("confirm-dialog", &["tab", "tab", "enter"]),
    ("dialog", &["tab", "tab", "enter"]),
    ("drawer", &["tab", "tab", "enter"]),
    (
        "context-menu",
        &[
            "tab",
            "tab",
            "tab",
            "tab",
            "shift-f10",
            "down",
            "down",
            "right",
        ],
    ),
    ("dropdown-menu", &["tab", "tab", "tab", "enter"]),
    ("menu-bar", &["tab", "tab", "enter", "down", "right"]),
    ("navbar", &["tab", "enter"]),
    ("popover", &["tab", "enter"]),
    ("sidebar", &["tab", "tab", "tab", "enter"]),
    ("lightbox", &["tab", "enter"]),
    ("listbox", &["tab"]),
    ("select", &["tab", "tab", "tab", "space", "down"]),
];

/// Pictures of the whole app: the name, the page, the width of the window, the theme, and the keys.
const APP: &[(&str, &str, f32, ColorMode, &[&str])] = &[
    ("start", "start", 1100., ColorMode::Light, &[]),
    ("installation", "installation", 1100., ColorMode::Dark, &[]),
    ("rules", "rules", 1100., ColorMode::Light, &[]),
    ("foundations", "foundations", 1100., ColorMode::Light, &[]),
    (
        "foundations-dark",
        "foundations",
        1100.,
        ColorMode::Dark,
        &[],
    ),
    (
        "accessibility",
        "accessibility",
        1100.,
        ColorMode::Light,
        &[],
    ),
    ("component", "button", 1100., ColorMode::Light, &[]),
    ("component-800", "table", 800., ColorMode::Dark, &[]),
    ("component-480", "card", 480., ColorMode::Light, &[]),
    ("missing", "captcha", 1100., ColorMode::Light, &[]),
    (
        "search",
        "start",
        1100.,
        ColorMode::Light,
        &["ctrl-k", "d", "a", "t", "e"],
    ),
];

/// The page with many different controls. It also has an image with high contrast.
const CONTRAST: &str = "field-layout";

struct Frame(AnyView);

impl Render for Frame {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().w_full().p(length(24.)).child(self.0.clone())
    }
}

/// The view of the whole window.
struct Root(AnyView);

impl Render for Root {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        self.0.clone()
    }
}

type Open = Box<dyn FnOnce(&mut Window, &mut App) -> AnyView>;

struct Picture {
    name: String,
    width: f32,
    height: f32,
    color_mode: ColorMode,
    density: Density,
    high_contrast: bool,
    /// The person presses them before the picture.
    keys: &'static [&'static str],
    scale: f32,
    open: Open,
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
    let wanted = |page: &str| only.is_empty() || only.split(',').any(|id| id == page);
    let mut check = |picture: Picture| {
        let name = picture.name.clone();
        let actual = capture(picture);
        let baseline = baselines.join(&name);
        if update {
            save(&actual, &baseline);
            compress(&baseline);
            return;
        }
        save(&actual, &output.join(&name));
        if cfg!(target_os = "linux")
            && scale == 1.
            && let Err(difference) = compare(&baseline, &actual)
        {
            failures.push(format!("{name}: {difference}"));
        }
    };
    for page in PAGES {
        if !wanted(page.id) {
            continue;
        }
        // Every page has the dark image when a person looks at the images.
        let dark = page.dark || scale != 1.;
        let compact = Density::Compact;
        let mut pictures = vec![("light", ColorMode::Light, compact, &[][..])];
        if dark {
            pictures.push(("dark", ColorMode::Dark, compact, &[]));
        }
        if page.sizes {
            pictures.push(("comfortable", ColorMode::Light, Density::Comfortable, &[]));
            pictures.push(("dense", ColorMode::Light, Density::Dense, &[]));
        }
        if let Some((_, keys)) = OPEN.iter().find(|(id, _)| *id == page.id) {
            pictures.push(("open-light", ColorMode::Light, compact, keys));
            if dark {
                pictures.push(("open-dark", ColorMode::Dark, compact, keys));
            }
        }
        if WIDE_PAGES.contains(&page.id) {
            pictures.push(("wide", ColorMode::Light, compact, &[]));
        }
        if page.id == CONTRAST {
            pictures.push(("contrast", ColorMode::Light, compact, &[]));
        }
        for (name, color_mode, density, keys) in pictures {
            let layer = !keys.is_empty() && LAYERS.contains(&page.id);
            let picture = Picture {
                name: format!("{}.{name}.png", page.id),
                width: if name == "wide" { WIDE } else { WIDTH },
                height: if layer { LAYER_HEIGHT } else { HEIGHT },
                color_mode,
                density,
                high_contrast: name == "contrast",
                keys,
                scale,
                open: Box::new(|window, cx| {
                    let view = (page.open)(window, cx);
                    cx.new(|_| Frame(view)).into()
                }),
            };
            check(picture);
        }
    }
    // The whole app. These images are not stored, because each change of a text of the documentation changes them.
    if wanted("gallery") {
        for (name, page, width, color_mode, keys) in APP {
            let image = capture(Picture {
                name: String::new(),
                width: *width,
                height: 800.,
                color_mode: *color_mode,
                density: Density::Compact,
                high_contrast: false,
                keys,
                scale,
                open: Box::new(|window, cx| {
                    let place = Place::find(page).unwrap_or_else(Place::first);
                    cx.new(|cx| Gallery::new(place, |_| (), window, cx)).into()
                }),
            });
            save(&image, &output.join(format!("gallery.{name}.png")));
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

fn capture(picture: Picture) -> RgbaImage {
    let Picture {
        color_mode,
        density,
        high_contrast,
        keys,
        scale,
        open,
        ..
    } = picture;
    let mut cx = HeadlessAppContext::with_platform(
        platform::current_platform(true).text_system(),
        std::sync::Arc::new(()),
        platform::current_headless_renderer,
    );
    cx.update(|cx| {
        cofob_design_system::init(cx);
        Theme::set_color_mode(color_mode, cx);
        Theme::set_density(density, cx);
        Theme::set_high_contrast(high_contrast, cx);
        // Spinners stand still.
        cx.set_reduce_motion(true);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(gpui::Bounds {
                origin: Default::default(),
                size: size(px(picture.width), px(picture.height)),
            })),
            focus: false,
            show: false,
            ..Default::default()
        };
        open_window(options, cx, move |window, cx| {
            let view = open(window, cx);
            cx.new(|_| Root(view))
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
    let mut png = std::io::Cursor::new(Vec::new());
    // The background is opaque, so the images need no alpha channel.
    image::DynamicImage::from(image.clone())
        .into_rgb8()
        .write_to(&mut png, image::ImageFormat::Png)
        .unwrap();
    std::fs::write(path, png.into_inner()).unwrap();
}

/// Makes a stored image smaller without a change of its pixels.
fn compress(path: &Path) {
    let file = path.to_path_buf();
    let options = oxipng::Options::max_compression();
    oxipng::optimize(
        &file.clone().into(),
        &oxipng::OutFile::from_path(file),
        &options,
    )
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
