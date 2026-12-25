use cofob_design_system::{ColorMode, Density, Theme};
use cofob_design_system_gallery::{Gallery, PAGES};
use gpui::{
    AppContext as _, Bounds, KeyBinding, Menu, MenuItem, TaskExt as _, TitlebarOptions,
    WindowBounds, WindowOptions, actions, px, size,
};

actions!(gallery, [Quit]);

/// `gallery [page] [light|dark] [comfortable|compact|dense]`
fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    let has = |name: &str| arguments.iter().any(|argument| argument == name);
    let page = PAGES.iter().position(|page| has(page.id)).unwrap_or(0);
    let color_mode = match (has("light"), has("dark")) {
        (true, _) => ColorMode::Light,
        (_, true) => ColorMode::Dark,
        _ => ColorMode::System,
    };
    let density = match (has("comfortable"), has("dense")) {
        (true, _) => Density::Comfortable,
        (_, true) => Density::Dense,
        _ => Density::Compact,
    };

    gpui_kit::platform::application().run(move |cx| {
        cofob_design_system::init(cx);
        Theme::set_color_mode(color_mode, cx);
        Theme::set_density(density, cx);

        cx.on_action(|_: &Quit, cx| cx.quit());
        cx.bind_keys([KeyBinding::new("secondary-q", Quit, None)]);
        cx.set_menus(vec![
            Menu::new("Gallery").items([MenuItem::action("Quit", Quit)]),
        ]);
        cx.on_window_closed(|cx, _| {
            if cx.windows().is_empty() {
                cx.quit();
            }
        })
        .detach();

        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(Bounds::centered(
                None,
                size(px(1100.), px(800.)),
                cx,
            ))),
            titlebar: Some(TitlebarOptions {
                title: Some("cofob design system".into()),
                ..Default::default()
            }),
            ..Default::default()
        };
        cofob_design_system::open_window(options, cx, move |window, cx| {
            cx.new(|cx| Gallery::new(page, window, cx))
        })
        .detach_and_log_err(cx);
        cx.activate(true);
    });
}
