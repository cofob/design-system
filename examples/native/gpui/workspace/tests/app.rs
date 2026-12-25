//! The workspace application without a screen.

use std::{path::PathBuf, time::Duration};

use gpui::{
    AnyWindowHandle, App, AppContext as _, TestAppContext, VisualTestContext, Window,
    WindowOptions, px, size,
};
use gpui_kit::test::TestWindowExt as _;
use jiff::tz::TimeZone;
use serde_json::Value;
use workspace::{Main, Options, Status, Workspace};

const WIDE: (f32, f32) = (1360., 860.);

fn options(folder: Option<PathBuf>) -> Options {
    Options {
        now: "2026-07-20T09:41:00Z".parse().ok(),
        time_zone: TimeZone::UTC,
        folder,
        devices: false,
    }
}

/// Opens the window after the first dialog.
fn open(
    cx: &mut TestAppContext,
    window: (f32, f32),
    address: &str,
    folder: Option<PathBuf>,
) -> VisualTestContext {
    cx.update(|cx| {
        cofob_design_system::init(cx);
        workspace::init(options(folder), cx);
        Workspace::change(cx, |workspace, _| workspace.data.welcomed = true);
    });
    show(cx, window, address)
}

fn show(cx: &mut TestAppContext, (width, height): (f32, f32), address: &str) -> VisualTestContext {
    let address = address.to_string();
    cx.update(move |cx| {
        cx.set_reduce_motion(true);
        workspace::open(address, cx);
        cofob_design_system::open_window(WindowOptions::default(), cx, move |window, cx| {
            window.resize(size(px(width), px(height)));
            cx.new(|cx| Main::new(window, cx))
        })
        .detach();
    });
    cx.run_until_parked();
    let window: AnyWindowHandle = cx.windows()[0];
    let mut cx = VisualTestContext::from_window(window, cx);
    cx.simulate_accessibility_activation();
    act(&mut cx, |window, _| window.activate_window());
    wait(&mut cx, 1);
    cx
}

fn act<R>(cx: &mut VisualTestContext, action: impl FnOnce(&mut Window, &mut App) -> R) -> R {
    let result = cx.update(action);
    cx.run_until_parked();
    cx.update(|window, cx| {
        window.refresh();
        window.render_frame(cx);
    });
    result
}

/// Draws the frames that a layout needs to know its size.
fn settle(cx: &mut VisualTestContext) {
    for _ in 0..4 {
        act(cx, |window, cx| window.simulate_next_frame(cx));
    }
}

fn press(cx: &mut VisualTestContext, keys: &str) {
    for key in keys.split(' ') {
        let key = match key.strip_prefix("mod-") {
            Some(key) if cfg!(target_os = "macos") => format!("cmd-{key}"),
            Some(key) => format!("ctrl-{key}"),
            None => key.to_string(),
        };
        act(cx, |window, cx| window.press(&key, cx));
        settle(cx);
    }
}

fn write(cx: &mut VisualTestContext, text: &str) {
    let keys: Vec<String> = text
        .chars()
        .map(|char| match char {
            ' ' => "space".into(),
            char => char.to_string(),
        })
        .collect();
    press(cx, &keys.join(" "));
}

fn wait(cx: &mut VisualTestContext, seconds: u64) {
    for _ in 0..seconds * 10 {
        cx.executor().advance_clock(Duration::from_millis(100));
        cx.run_until_parked();
    }
    settle(cx);
}

fn tree(cx: &mut VisualTestContext) -> Value {
    let json = cx.update(|window, _| window.debug_a11y_tree_json());
    serde_json::from_str(&json.expect("an accessibility tree")).unwrap()
}

/// The names of the elements with this role.
fn names(cx: &mut VisualTestContext, role: &str) -> Vec<String> {
    let tree = tree(cx);
    let nodes = tree["nodes"].as_object().unwrap().values();
    nodes
        .map(|node| &node["aria"])
        .filter(|node| node["role"] == role)
        .map(|node| node["label"].as_str().or(node["value"].as_str()))
        .map(|name| name.unwrap_or_default().to_string())
        .collect()
}

fn has(cx: &mut VisualTestContext, role: &str, name: &str) -> bool {
    names(cx, role).iter().any(|known| known.contains(name))
}

/// The name of the element with the focus.
fn focused(cx: &mut VisualTestContext) -> String {
    let tree = tree(cx);
    let ids = [&tree["active_descendant_focus"], &tree["gpui_focus"]];
    let id = ids.into_iter().find_map(Value::as_str).unwrap_or_default();
    let name = tree["nodes"][id]["aria"]["label"].as_str();
    name.unwrap_or_default().to_string()
}

/// Moves the focus with Tab.
fn reach(cx: &mut VisualTestContext, name: &str) {
    for _ in 0..120 {
        if focused(cx) == name {
            return;
        }
        press(cx, "tab");
    }
    panic!("Tab does not reach {name}");
}

/// Opens a page as a link does.
fn go(cx: &mut VisualTestContext, address: &str) {
    let address = address.to_string();
    act(cx, |_, cx| workspace::open(address, cx));
    wait(cx, 1);
}

fn path(cx: &mut VisualTestContext) -> String {
    cx.update(|_, cx| workspace::current(cx).path)
}

fn note_exists(cx: &mut VisualTestContext, id: &str) -> bool {
    cx.update(|_, cx| Workspace::get(cx).note(id).is_some())
}

#[gpui_kit::test]
fn the_first_dialog_asks_for_the_profile(cx: &mut TestAppContext) {
    cx.update(|cx| {
        cofob_design_system::init(cx);
        workspace::init(options(None), cx);
    });
    let mut cx = show(cx, WIDE, "/");
    assert!(has(&mut cx, "Dialog", "Set up your profile"));
    // The field for the name is after the steps.
    reach(&mut cx, "Team");
    press(&mut cx, "tab mod-a");
    write(&mut cx, "kim");
    // Enter goes to the status, and then to the team.
    press(&mut cx, "enter");
    reach(&mut cx, "Next");
    press(&mut cx, "enter");
    reach(&mut cx, "Start");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert!(!has(&mut cx, "Dialog", "Set up your profile"));
    assert!(has(&mut cx, "Heading", "Monday, July 20"));
    let name = cx.update(|_, cx| Workspace::get(cx).you().name.clone());
    assert_eq!(name, "kim");
}

#[gpui_kit::test]
fn the_keyboard_adds_a_task_and_moves_it(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/", None);
    press(&mut cx, "mod-shift-n");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/tasks");
    // A task needs a title.
    reach(&mut cx, "Add");
    press(&mut cx, "enter");
    assert!(
        focused(&mut cx).starts_with("Title"),
        "{}",
        focused(&mut cx)
    );
    write(&mut cx, "paint the case");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert!(!has(&mut cx, "Dialog", "New task"));
    let id = cx.update(|_, cx| {
        let tasks = &Workspace::get(cx).data.tasks;
        let task = tasks.iter().find(|task| task.title == "paint the case");
        task.expect("the new task").id.clone()
    });
    go(&mut cx, &format!("/tasks?task={id}"));
    reach(&mut cx, "Mark as done");
    press(&mut cx, "enter");
    let status = cx.update(|_, cx| Workspace::get(cx).task(&id).unwrap().status);
    assert_eq!(status, Status::Done);
}

#[gpui_kit::test]
fn the_search_finds_the_text_of_a_note(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/", None);
    press(&mut cx, "mod-k");
    write(&mut cx, "28 bytes");
    wait(&mut cx, 1);
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/notes");
    assert!(has(&mut cx, "Heading", "Decisions"));
}

#[gpui_kit::test]
fn the_device_keeps_a_note(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("workspace-notes");
    std::fs::remove_dir_all(&folder).ok();
    let mut cx = open(cx, WIDE, "/notes", Some(folder.clone()));
    // An empty note opens in the editor, with the focus in the title.
    press(&mut cx, "mod-n");
    wait(&mut cx, 1);
    write(&mut cx, "paint");
    reach(&mut cx, "Text");
    write(&mut cx, "two layers");
    // The editor closes before its delay ends.
    press(&mut cx, "mod-1");
    wait(&mut cx, 1);
    act(&mut cx, |_, cx| {
        workspace::init(options(Some(folder)), cx);
        let note = Workspace::get(cx).latest_notes()[0];
        assert_eq!(
            (note.title.as_ref(), note.body.as_ref()),
            ("paint", "two layers")
        );
        assert!(note.versions.is_empty());
    });
}

#[gpui_kit::test]
fn a_deleted_note_and_a_restored_version_have_an_undo(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/notes?note=decisions", None);
    let body = |cx: &mut VisualTestContext| {
        cx.update(|_, cx| Workspace::get(cx).note("decisions").unwrap().body.clone())
    };
    let before = body(&mut cx);
    reach(&mut cx, "Versions");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    press(&mut cx, "tab enter");
    reach(&mut cx, "Restore this version");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert_ne!(body(&mut cx), before);
    reach(&mut cx, "Undo");
    press(&mut cx, "enter");
    assert_eq!(body(&mut cx), before);

    wait(&mut cx, 1);
    reach(&mut cx, "Delete");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert!(!note_exists(&mut cx, "decisions"));
    reach(&mut cx, "Undo");
    press(&mut cx, "enter");
    assert!(note_exists(&mut cx, "decisions"));
}

#[gpui_kit::test]
fn a_narrow_window_shows_the_list_or_a_note(cx: &mut TestAppContext) {
    let mut cx = open(cx, (390., 844.), "/notes", None);
    assert!(has(&mut cx, "SearchInput", "Search in notes"));
    go(&mut cx, "/notes?note=parts");
    assert!(!has(&mut cx, "SearchInput", "Search in notes"));
    reach(&mut cx, "All notes");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert!(has(&mut cx, "SearchInput", "Search in notes"));
    reach(&mut cx, "Menu");
    press(&mut cx, "enter");
    reach(&mut cx, "Files");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/files");
}

/// A damaged file keeps its text, and the copies of the files stay.
#[gpui_kit::test]
fn a_damaged_file_deletes_nothing(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("workspace-damaged");
    std::fs::remove_dir_all(&folder).ok();
    let copy = folder.join("files/0/plan.txt");
    std::fs::create_dir_all(copy.parent().unwrap()).unwrap();
    std::fs::write(&copy, "plan").unwrap();
    let read = |name: &str| std::fs::read_to_string(folder.join(name)).unwrap();
    std::fs::write(folder.join("workspace.json"), "{ damaged").unwrap();

    let mut cx = open(cx, WIDE, "/", Some(folder.clone()));
    let path = folder.join("workspace.old.json").display().to_string();
    let toasts = tree(&mut cx).to_string();
    assert!(toasts.contains("The saved data is not readable") && toasts.contains(&path));
    assert_eq!(read("workspace.old.json"), "{ damaged");
    // The new data is saved, and the next start reads it.
    assert!(read("workspace.json").contains("Order bearings"));
    act(&mut cx, |_, cx| {
        workspace::init(options(Some(folder.clone())), cx)
    });
    wait(&mut cx, 1);
    assert_eq!(std::fs::read_to_string(&copy).unwrap(), "plan");

    // The data of another version is a second old file.
    let newer = read("workspace.json").replace("\"version\":1", "\"version\":2");
    std::fs::write(folder.join("workspace.json"), &newer).unwrap();
    act(&mut cx, |_, cx| {
        workspace::init(options(Some(folder.clone())), cx)
    });
    wait(&mut cx, 1);
    assert_eq!(read("workspace.old.json"), "{ damaged");
    assert_eq!(read("workspace.old-2.json"), newer);
    assert_eq!(std::fs::read_to_string(&copy).unwrap(), "plan");
}

/// If there is no free name for the damaged file, the app does not replace it.
#[gpui_kit::test]
fn a_damaged_file_that_cannot_move_stays(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("workspace-blocked");
    std::fs::remove_dir_all(&folder).ok();
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("workspace.old.json"), "").unwrap();
    for number in 2..1000 {
        std::fs::write(folder.join(format!("workspace.old-{number}.json")), "").unwrap();
    }
    let state = folder.join("workspace.json");
    std::fs::write(&state, "{ damaged").unwrap();
    let mut cx = open(cx, WIDE, "/", Some(folder));
    act(&mut cx, |_, cx| Workspace::delete_note("parts", cx));
    wait(&mut cx, 1);
    assert_eq!(std::fs::read_to_string(&state).unwrap(), "{ damaged");
    assert!(
        tree(&mut cx)
            .to_string()
            .contains("The changes are not saved")
    );
}

#[gpui_kit::test]
fn the_copy_of_a_deleted_file_goes_away_at_the_next_start(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("workspace-deleted");
    std::fs::remove_dir_all(&folder).ok();
    let mut cx = open(cx, WIDE, "/files", Some(folder.clone()));
    wait(&mut cx, 1);
    // Two files of the user.
    let state = folder.join("workspace.json");
    let mut saved: Value = serde_json::from_slice(&std::fs::read(&state).unwrap()).unwrap();
    let copies = ["one", "two"].map(|id| {
        let copy = folder.join("files/0").join(format!("{id}.txt"));
        std::fs::create_dir_all(copy.parent().unwrap()).unwrap();
        std::fs::write(&copy, id).unwrap();
        let files = saved["files"].as_array_mut().unwrap();
        let mut file = files[0].clone();
        file["id"] = id.into();
        file["path"] = copy.to_str().unwrap().into();
        files.push(file);
        copy
    });
    std::fs::write(&state, saved.to_string()).unwrap();
    let start = |cx: &mut VisualTestContext| {
        act(cx, |_, cx| {
            workspace::init(options(Some(folder.clone())), cx)
        });
        wait(cx, 1);
    };
    start(&mut cx);
    act(&mut cx, |_, cx| Workspace::delete_file("one", cx));
    wait(&mut cx, 1);
    assert!(copies[0].exists());
    start(&mut cx);
    assert!(!copies[0].exists());
    assert!(copies[1].exists());
}

/// Each control has a name, and each dialog opens.
#[gpui_kit::test]
fn everything_has_a_name(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/", None);
    let check = |cx: &mut VisualTestContext, place: &str| {
        for _ in 0..50 {
            press(cx, "tab");
            assert_ne!(focused(cx), "", "{place}: the focus has no name");
        }
        for role in [
            "Button",
            "CheckBox",
            "ColumnHeader",
            "ComboBox",
            "Dialog",
            "Heading",
            "Image",
            "Link",
            "MenuItem",
            "RadioButton",
            "SearchInput",
            "Slider",
            "Switch",
            "Tab",
            "Table",
            "TextInput",
        ] {
            for name in names(cx, role) {
                assert!(!name.trim().is_empty(), "{place}: a {role} has no name");
            }
        }
    };
    for (address, heading) in [
        ("/", "Monday, July 20"),
        ("/tasks", "Tasks"),
        ("/tasks?person=lena", "Tasks"),
        ("/tasks?task=bearings", "Task"),
        ("/tasks?new=1", "New task"),
        ("/notes", "Notes"),
        ("/notes?note=new-station", "Prepare a new station"),
        ("/files", "Files"),
        ("/files?file=test-site", "test-site.webp"),
        ("/files?file=anemometer", "anemometer.webm"),
        ("/files?file=buzzer-storm", "buzzer-storm.wav"),
        ("/files?file=wind-tests", "wind-tests.cast"),
        ("/files?file=pins", "pins.h"),
        ("/files?upload=1", "Upload files"),
        ("/settings", "Settings"),
        ("/missing", "Page not found"),
    ] {
        go(&mut cx, address);
        assert!(
            has(&mut cx, "Heading", heading),
            "{address} has no {heading}"
        );
        check(&mut cx, address);
    }
}
