use std::sync::Arc;

use cofob_design_system::{
    Button, ColorMode, Density, DensityExt as _, FONT_FAMILY, ScrollArea, Switch, TextField,
    TextFieldState, Theme, ThemeProvider, color, open_window, tokens::Palette,
};
use gpui::{
    AnyWindowHandle, App, AppContext as _, Bounds, Context, Entity, Font, FontWeight,
    HeadlessAppContext, IntoElement, ParentElement as _, Pixels, Render, Rgba, ScrollHandle,
    Styled as _, Window, WindowBounds, WindowOptions, div, font, point, px, size,
};
use gpui_kit::{platform, test::TestWindowExt as _};
use image::RgbaImage;

pub fn run() {
    font_weights_have_their_own_faces();
    the_focus_ring_is_not_clipped_by_a_scroll_area();
    a_partly_hidden_control_has_a_clipped_focus_ring();
    each_control_shows_the_focus_ring();
    density_changes_only_inside_the_provider();
    zoom_scales_controls();
    println!("rendering: ok");
}

fn context() -> HeadlessAppContext {
    let mut cx = HeadlessAppContext::with_platform(
        platform::current_platform(true).text_system(),
        Arc::new(()),
        platform::current_headless_renderer,
    );
    cx.update(|cx| {
        cofob_design_system::init(cx);
        Theme::set_color_mode(ColorMode::Light, cx);
        cx.set_reduce_motion(true);
    });
    cx
}

fn open<V: Render>(
    cx: &mut HeadlessAppContext,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V> + 'static,
) -> AnyWindowHandle {
    let options = WindowOptions {
        window_bounds: Some(WindowBounds::Windowed(Bounds {
            origin: Default::default(),
            size: size(px(320.), px(240.)),
        })),
        focus: false,
        show: false,
        ..Default::default()
    };
    cx.update(|cx| open_window(options, cx, build).detach());
    cx.run_until_parked();
    let window = cx.update(|cx| cx.windows()[0]);
    cx.simulate_window_scale_factor_change(window, 1.);
    frame(cx, window, |_, _| {});
    window
}

fn frame<R>(
    cx: &mut HeadlessAppContext,
    window: AnyWindowHandle,
    act: impl FnOnce(&mut Window, &mut App) -> R,
) -> R {
    let result = cx
        .update_window(window, |_, window, cx| {
            let result = act(window, cx);
            window.render_frame(cx);
            result
        })
        .unwrap();
    cx.run_until_parked();
    cx.update_window(window, |_, window, cx| window.render_frame(cx))
        .unwrap();
    result
}

fn is_focus_color(image: &RgbaImage, x: Pixels, y: Pixels) -> bool {
    let focus = Rgba::from(color(Palette::LIGHT.focus));
    let pixel = image.get_pixel(f32::from(x) as u32, f32::from(y) as u32);
    [focus.r, focus.g, focus.b]
        .iter()
        .zip(pixel.0)
        .all(|(expected, actual)| ((expected * 255.) as i32 - i32::from(actual)).abs() <= 2)
}

fn font_weights_have_their_own_faces() {
    let mut cx = context();
    cx.update(|cx| {
        let width = |weight: f32| {
            let font = Font {
                weight: FontWeight(weight),
                ..font(FONT_FAMILY)
            };
            let text = cx.text_system();
            let id = text.resolve_font(&font);
            "Save changes"
                .chars()
                .map(|character| f32::from(text.advance(id, px(100.), character).unwrap().width))
                .sum::<f32>()
        };
        let widths = [400., 500., 600., 700.].map(width);
        assert!(
            widths.is_sorted_by(|a, b| a < b),
            "each weight needs its own font: {widths:?}"
        );
    });
}

struct List {
    scroll: ScrollHandle,
}

impl Render for List {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().pt(px(40.)).px(px(40.)).child(
            div().h(px(90.)).w(px(200.)).child(
                ScrollArea::new("list")
                    .track_scroll(&self.scroll)
                    .children((0..6_usize).map(|index| {
                        Button::new(("item", index), format!("Item {index}")).full_width(true)
                    })),
            ),
        )
    }
}

fn list(tabs: usize) -> (HeadlessAppContext, AnyWindowHandle, ScrollHandle) {
    let mut cx = context();
    let scroll = ScrollHandle::new();
    let window = open(&mut cx, {
        let scroll = scroll.clone();
        move |_, cx| cx.new(|_| List { scroll })
    });
    for _ in 0..tabs {
        frame(&mut cx, window, |window, cx| window.press("tab", cx));
    }
    (cx, window, scroll)
}

fn the_focus_ring_is_not_clipped_by_a_scroll_area() {
    let (mut cx, window, scroll) = list(4);
    let control = frame(&mut cx, window, |window, _| {
        window.find(("item", 3_usize)).bounds()
    });
    let viewport = scroll.bounds();
    assert_eq!(
        control.bottom(),
        viewport.bottom(),
        "Tab moves the control to the edge"
    );
    let image = cx.capture_screenshot(window).unwrap();
    save(&image, "focus-ring.scroll.png");
    // The compact density has an offset of 2 and a width of 3.
    let ring = px(3.5);
    let center = control.center();
    for (x, y) in [
        (center.x, control.bottom() + ring),
        (center.x, control.top() - ring),
        (control.left() - ring, center.y),
        (control.right() + ring, center.y),
    ] {
        assert!(is_focus_color(&image, x, y), "no focus ring at {x:?} {y:?}");
    }
    assert!(!is_focus_color(&image, center.x, control.bottom() + px(1.)));
}

fn a_partly_hidden_control_has_a_clipped_focus_ring() {
    let (mut cx, window, scroll) = list(4);
    frame(&mut cx, window, |_, _| {
        scroll.set_offset(scroll.offset() + point(px(0.), px(12.)));
    });
    let control = frame(&mut cx, window, |window, _| {
        window.find(("item", 3_usize)).bounds()
    });
    let viewport = scroll.bounds();
    assert!(control.bottom() > viewport.bottom());
    let image = cx.capture_screenshot(window).unwrap();
    save(&image, "focus-ring.clipped.png");
    let center = control.center();
    assert!(is_focus_color(&image, center.x, control.top() - px(3.5)));
    for y in 0..40 {
        let y = viewport.bottom() + px(y as f32);
        assert!(!is_focus_color(&image, center.x, y), "a ring at {y:?}");
    }
}

struct Controls {
    text: Entity<TextFieldState>,
}

impl Render for Controls {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .flex()
            .flex_col()
            .items_start()
            .gap(px(24.))
            .p(px(24.))
            .child(Button::new("button", "Save"))
            .child(TextField::new(&self.text).label("Name"))
            .child(Switch::new("switch", "Build notifications"))
    }
}

fn controls() -> (HeadlessAppContext, AnyWindowHandle) {
    let mut cx = context();
    let window = open(&mut cx, |window, cx| {
        let text = cx.new(|cx| TextFieldState::new(window, cx));
        cx.new(|_| Controls { text })
    });
    (cx, window)
}

fn focus_pixels(cx: &mut HeadlessAppContext, window: AnyWindowHandle) -> usize {
    let image = cx.capture_screenshot(window).unwrap();
    let (width, height) = image.dimensions();
    (0..height)
        .flat_map(|y| (0..width).map(move |x| (px(x as f32), px(y as f32))))
        .filter(|(x, y)| is_focus_color(&image, *x, *y))
        .count()
}

fn each_control_shows_the_focus_ring() {
    let (mut cx, window) = controls();
    assert_eq!(focus_pixels(&mut cx, window), 0);
    for name in ["button", "text-field", "switch"] {
        frame(&mut cx, window, |window, cx| window.press("tab", cx));
        let pixels = focus_pixels(&mut cx, window);
        save(
            &cx.capture_screenshot(window).unwrap(),
            &format!("focus-ring.{name}.png"),
        );
        assert!(pixels > 150, "{name} has {pixels} focus pixels");
    }
    // A click focuses a button without a ring.
    frame(&mut cx, window, |window, cx| window.click("button", cx));
    assert_eq!(focus_pixels(&mut cx, window), 0);
}

struct Densities;

impl Render for Densities {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .flex()
            .flex_col()
            .items_start()
            .child(Button::new("before", "Save"))
            .child(
                ThemeProvider::new()
                    .density(Density::Dense)
                    .child(Button::new("dense", "Save"))
                    .child(
                        ThemeProvider::new()
                            .density(Density::Comfortable)
                            .child(Button::new("nested", "Save")),
                    ),
            )
            .child(Button::new("after", "Save"))
            .child(Button::new("own", "Save").density(Density::Comfortable))
    }
}

fn density_changes_only_inside_the_provider() {
    let mut cx = context();
    let window = open(&mut cx, |_, cx| cx.new(|_| Densities));
    let heights = frame(&mut cx, window, |window, _| {
        ["before", "dense", "nested", "after", "own"]
            .map(|id| f32::from(window.find(id).bounds().size.height))
    });
    assert_eq!(heights, [32., 24., 40., 32., 40.]);
    save(&cx.capture_screenshot(window).unwrap(), "density.png");
}

fn zoom_scales_controls() {
    let (mut cx, window) = controls();
    let height = |cx: &mut HeadlessAppContext| {
        frame(cx, window, |window, _| {
            window.find("button").bounds().size.height
        })
    };
    assert_eq!(height(&mut cx), px(32.));
    cx.update(|cx| Theme::set_zoom(2., cx));
    frame(&mut cx, window, |_, _| {});
    assert_eq!(height(&mut cx), px(64.));
}

fn save(image: &RgbaImage, name: &str) {
    image
        .save(std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join(name))
        .unwrap();
}
