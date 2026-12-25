use cofob_design_system::{ColorMode, Density, Theme};
use cofob_design_system_gallery::{Gallery, Place, last_page};
use gpui::{
    AppContext as _, Bounds, KeyBinding, Menu, MenuItem, TitlebarOptions, WindowBounds,
    WindowOptions, actions, px, size,
};

actions!(gallery, [Quit]);

/// `gallery [page] [light|dark] [comfortable|compact|dense]`. Without a page, the last one opens.
fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    let has = |name: &str| arguments.iter().any(|argument| argument == name);
    let last = || Place::find(&last_page::read()?);
    let place = arguments
        .iter()
        .find_map(|argument| Place::find(argument))
        .or_else(last)
        .unwrap_or_else(Place::first);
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
        let quit = if cfg!(target_os = "macos") {
            "cmd-q"
        } else {
            "ctrl-q"
        };
        cx.bind_keys([KeyBinding::new(quit, Quit, None)]);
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
        let window = cofob_design_system::open_window(options, cx, move |window, cx| {
            cx.new(|cx| Gallery::new(place, last_page::write, window, cx))
        });
        cx.spawn(async move |_| window.await.expect("the window opens"))
            .detach();
        cx.activate(true);
    });
}
