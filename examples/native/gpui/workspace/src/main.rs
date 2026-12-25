use gpui::{
    AppContext as _, Bounds, KeyBinding, Menu, MenuItem, OsAction, TitlebarOptions, WindowBounds,
    WindowOptions, actions, px, size,
};
use gpui_kit::base::input::{Copy, Cut, Paste, Redo, SelectAll, Undo};
use workspace::{
    Back, Forward, Main, NewNote, NewTask, OpenFiles, OpenNotes, OpenSettings, OpenTasks,
    OpenToday, Options, Search, SearchPage, UploadFiles,
};

actions!(workspace, [Quit]);

/// `workspace [address]`. An address such as `/notes?note=parts` opens a page.
fn main() {
    let address = std::env::args().nth(1);
    gpui_kit::platform::application().run(move |cx| {
        cofob_design_system::init(cx);
        workspace::init(Options::system(), cx);
        if let Some(address) = address {
            workspace::open(address, cx);
        }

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

        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(Bounds::centered(
                None,
                size(px(1360.), px(860.)),
                cx,
            ))),
            window_min_size: Some(size(px(360.), px(480.))),
            titlebar: Some(TitlebarOptions {
                title: Some("Weather station".into()),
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
        Menu::new("Weather station").items([
            MenuItem::action("Settings…", OpenSettings),
            MenuItem::separator(),
            MenuItem::action("Quit Weather station", Quit),
        ]),
        Menu::new("File").items([
            MenuItem::action("New Note", NewNote),
            MenuItem::action("New Task…", NewTask),
            MenuItem::action("Upload Files…", UploadFiles),
        ]),
        Menu::new("Edit").items([
            MenuItem::os_action("Undo", Undo, OsAction::Undo),
            MenuItem::os_action("Redo", Redo, OsAction::Redo),
            MenuItem::separator(),
            MenuItem::os_action("Cut", Cut, OsAction::Cut),
            MenuItem::os_action("Copy", Copy, OsAction::Copy),
            MenuItem::os_action("Paste", Paste, OsAction::Paste),
            MenuItem::os_action("Select All", SelectAll, OsAction::SelectAll),
            MenuItem::separator(),
            MenuItem::action("Find", SearchPage),
        ]),
        Menu::new("Go").items([
            MenuItem::action("Back", Back),
            MenuItem::action("Forward", Forward),
            MenuItem::separator(),
            MenuItem::action("Today", OpenToday),
            MenuItem::action("Tasks", OpenTasks),
            MenuItem::action("Notes", OpenNotes),
            MenuItem::action("Files", OpenFiles),
            MenuItem::separator(),
            MenuItem::action("Search…", Search),
        ]),
    ]
}
