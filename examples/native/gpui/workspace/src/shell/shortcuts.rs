use gpui::{Action, App, Context, KeyBinding, Window, actions};

use super::Main;
use crate::{pages, router};

actions!(
    weather_station,
    [
        Search,
        SearchPage,
        Back,
        Forward,
        OpenToday,
        OpenTasks,
        OpenNotes,
        OpenFiles,
        OpenSettings,
        NewNote,
        NewTask,
        UploadFiles
    ]
);

const BACK: &str = if cfg!(target_os = "macos") {
    "mod+["
} else {
    "alt+left"
};
const FORWARD: &str = if cfg!(target_os = "macos") {
    "mod+]"
} else {
    "alt+right"
};

type MakeAction = fn() -> Box<dyn Action>;

/// The keys, the action, and the name for the list in the settings.
pub const SHORTCUTS: [(&str, MakeAction, &str); 12] = [
    ("mod+k", || Box::new(Search), "Search"),
    (
        "mod+f",
        || Box::new(SearchPage),
        "Search in the notes or files",
    ),
    ("mod+n", || Box::new(NewNote), "New note"),
    ("mod+shift+n", || Box::new(NewTask), "New task"),
    ("mod+u", || Box::new(UploadFiles), "Upload files"),
    ("mod+1", || Box::new(OpenToday), "Today"),
    ("mod+2", || Box::new(OpenTasks), "Tasks"),
    ("mod+3", || Box::new(OpenNotes), "Notes"),
    ("mod+4", || Box::new(OpenFiles), "Files"),
    ("mod+,", || Box::new(OpenSettings), "Settings"),
    (BACK, || Box::new(Back), "Last page"),
    (FORWARD, || Box::new(Forward), "Next page"),
];

pub fn bind_keys(cx: &mut App) {
    // `secondary` is Cmd on macOS and Ctrl on the other systems.
    let bindings = SHORTCUTS.map(|(keys, action, _)| {
        let keys = keys.replace("mod", "secondary").replace('+', "-");
        KeyBinding::load(&keys, action(), None, false, None, cx).expect("the keys are correct")
    });
    cx.bind_keys(bindings);
}

/// Follows the shortcuts and the menu bar, wherever the focus is.
pub fn handle(window: &Window, cx: &mut Context<Main>) {
    on_action(window, cx, |this, _: &Search, _, cx| {
        this.search_open = !this.search_open;
        cx.notify();
    });
    on_action(window, cx, |this, _: &SearchPage, window, cx| {
        this.focus_search(window, cx);
    });
    on_action(window, cx, |_, _: &Back, _, cx| router::back(cx));
    on_action(window, cx, |_, _: &Forward, _, cx| router::forward(cx));
    on_action(window, cx, |_, _: &OpenToday, _, cx| router::open("/", cx));
    on_action(window, cx, |_, _: &OpenTasks, _, cx| {
        router::open("/tasks", cx)
    });
    on_action(window, cx, |_, _: &OpenNotes, _, cx| {
        router::open("/notes", cx)
    });
    on_action(window, cx, |_, _: &OpenFiles, _, cx| {
        router::open("/files", cx)
    });
    on_action(window, cx, |_, _: &OpenSettings, _, cx| {
        router::open("/settings", cx);
    });
    on_action(window, cx, |_, _: &NewNote, _, cx| pages::create_note(cx));
    on_action(window, cx, |_, _: &NewTask, _, cx| {
        router::open("/tasks?new=1", cx);
    });
    on_action(window, cx, |_, _: &UploadFiles, _, cx| {
        router::open("/files?upload=1", cx);
    });
}

fn on_action<A: Action>(
    window: &Window,
    cx: &mut Context<Main>,
    run: fn(&mut Main, &A, &mut Window, &mut Context<Main>),
) {
    let (main, window) = (cx.weak_entity(), window.window_handle());
    App::on_action(cx, move |action: &A, cx| {
        let (main, action) = (main.clone(), action.boxed_clone());
        // The window is busy with the key now.
        cx.defer(move |cx| {
            window
                .update(cx, |_, window, cx| {
                    if let Some(action) = action.as_any().downcast_ref::<A>() {
                        main.update(cx, |main, cx| run(main, action, window, cx))
                            .ok();
                    }
                })
                .ok();
        });
    });
}
