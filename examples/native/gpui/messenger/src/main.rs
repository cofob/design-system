use std::{cell::OnceCell, rc::Rc};

use gpui::{
    AppContext as _, AsyncApp, Bounds, KeyBinding, Menu, MenuItem, OsAction, TitlebarOptions,
    WindowBounds, WindowOptions, actions, px, size,
};
use gpui_kit::base::input::{Copy, Cut, Paste, Redo, SelectAll, Undo};
use messenger::{
    Main, Messenger, NewChat, NewGroup, NextChat, OpenSettings, Options, PreviousChat, SCHEME,
    Search,
};

actions!(messenger, [Quit]);

/// `messenger [link]`. A link such as `cofob-messenger://chat/ridge` opens a chat.
fn main() {
    let link = std::env::args().nth(1);
    let app: Rc<OnceCell<AsyncApp>> = Rc::default();
    let application = gpui_kit::platform::application();
    application.on_open_urls({
        let app = app.clone();
        move |links| {
            if let Some(app) = app.get() {
                app.update(|cx| links.iter().for_each(|link| messenger::open_link(link, cx)));
            }
        }
    });
    application.run(move |cx| {
        cofob_design_system::init(cx);
        messenger::init(Options::system(), cx);
        app.set(cx.to_async()).ok();

        cx.on_action(|_: &Quit, cx| cx.quit());
        let quit = if cfg!(target_os = "macos") {
            "cmd-q"
        } else {
            "ctrl-q"
        };
        cx.bind_keys([KeyBinding::new(quit, Quit, None)]);
        cx.set_menus(menus());
        cx.on_window_closed(|cx, _| {
            if cx.windows().is_empty() {
                cx.quit();
            }
        })
        .detach();
        cx.on_system_notification_response(|response, cx| {
            Messenger::change(cx, |messenger, cx| {
                messenger.open_notification(&response.tag, cx);
            });
            cx.activate(true);
        });
        // Only an application bundle of macOS can have links. Other systems give an error here.
        cx.register_url_scheme(SCHEME).detach();
        if let Some(link) = link.filter(|link| link.starts_with(SCHEME)) {
            messenger::open_link(&link, cx);
        }

        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(Bounds::centered(
                None,
                size(px(1280.), px(820.)),
                cx,
            ))),
            window_min_size: Some(size(px(360.), px(480.))),
            titlebar: Some(TitlebarOptions {
                title: Some("Messenger".into()),
                ..Default::default()
            }),
            ..Default::default()
        };
        let window = cofob_design_system::open_window(options, cx, |window, cx| {
            cx.new(|cx| Main::new(window, cx))
        });
        cx.spawn(async move |_| window.await.expect("the window opens"))
            .detach();
        cx.activate(true);
    });
}

/// The menu bar of macOS. The other systems have the same actions in the window.
fn menus() -> Vec<Menu> {
    vec![
        Menu::new("Messenger").items([
            MenuItem::action("Settings…", OpenSettings),
            MenuItem::separator(),
            MenuItem::action("Quit Messenger", Quit),
        ]),
        Menu::new("File").items([
            MenuItem::action("New Chat", NewChat),
            MenuItem::action("New Group", NewGroup),
        ]),
        Menu::new("Edit").items([
            MenuItem::os_action("Undo", Undo, OsAction::Undo),
            MenuItem::os_action("Redo", Redo, OsAction::Redo),
            MenuItem::separator(),
            MenuItem::os_action("Cut", Cut, OsAction::Cut),
            MenuItem::os_action("Copy", Copy, OsAction::Copy),
            MenuItem::os_action("Paste", Paste, OsAction::Paste),
            MenuItem::os_action("Select All", SelectAll, OsAction::SelectAll),
        ]),
        Menu::new("View").items([
            MenuItem::action("Search", Search),
            MenuItem::separator(),
            MenuItem::action("Next Chat", NextChat),
            MenuItem::action("Previous Chat", PreviousChat),
        ]),
    ]
}
