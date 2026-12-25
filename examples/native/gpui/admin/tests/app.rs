//! The admin application without a screen.

use std::{path::PathBuf, time::Duration};

use admin::{Clock, Main, Options, Settings, Store};
use gpui::{
    AnyWindowHandle, App, AppContext as _, TestAppContext, VisualTestContext, Window,
    WindowOptions, px, size,
};
use gpui_kit::test::TestWindowExt as _;
use serde_json::Value;

const WIDE: (f32, f32) = (1360., 860.);

fn open(
    cx: &mut TestAppContext,
    (width, height): (f32, f32),
    address: &str,
    folder: Option<PathBuf>,
) -> VisualTestContext {
    let address = address.to_string();
    cx.update(move |cx| {
        cofob_design_system::init(cx);
        cx.set_reduce_motion(true);
        let options = Options {
            clock: Clock("2026-07-20T09:41:00Z".parse().ok()),
            folder,
            settings: Settings {
                time_zone: Some("UTC".into()),
                ..Settings::default()
            },
        };
        admin::init(options, cx);
        admin::open(address, cx);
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
    act(cx, |_, cx| admin::open(address, cx));
    wait(cx, 1);
}

fn path(cx: &mut VisualTestContext) -> String {
    cx.update(|_, cx| admin::current(cx).path)
}

fn service_exists(cx: &mut VisualTestContext, id: &str) -> bool {
    cx.update(|_, cx| Store::get(cx).service(id).is_some())
}

#[gpui_kit::test]
fn the_overview_is_open_at_the_start(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/", None);
    assert!(has(&mut cx, "Heading", "Overview"));
    assert!(has(&mut cx, "Link", "exports"));
}

#[gpui_kit::test]
fn the_keyboard_finds_a_service_and_deploys_it(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/", None);
    press(&mut cx, "g s");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/services");
    press(&mut cx, "/");
    write(&mut cx, "auth");
    wait(&mut cx, 1);
    reach(&mut cx, "auth");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/services/auth");
    let live = |cx: &mut VisualTestContext| {
        cx.update(|_, cx| Store::get(cx).service("auth").unwrap().version)
    };
    let before = live(&mut cx);
    reach(&mut cx, "Deploy");
    press(&mut cx, "enter");
    wait(&mut cx, 40);
    assert_eq!(live(&mut cx), before + 1);
}

#[gpui_kit::test]
fn a_deleted_service_comes_back(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/services", None);
    press(&mut cx, "/");
    reach(&mut cx, "Select auth");
    press(&mut cx, "space");
    reach(&mut cx, "Delete");
    press(&mut cx, "enter");
    assert!(!service_exists(&mut cx, "auth"));
    wait(&mut cx, 1);
    reach(&mut cx, "Undo");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert!(service_exists(&mut cx, "auth"));
}

#[gpui_kit::test]
fn a_failed_request_puts_the_old_data_back(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/services", None);
    act(&mut cx, |_, cx| {
        Store::change_settings(cx, |settings| settings.failing = true);
        Store::delete_services(vec!["auth".into()], cx);
    });
    assert!(!service_exists(&mut cx, "auth"));
    wait(&mut cx, 20);
    assert!(service_exists(&mut cx, "auth"));
}

#[gpui_kit::test]
fn unsaved_variables_ask_before_they_are_lost(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, "/services/auth/variables", None);
    reach(&mut cx, "Add variable");
    press(&mut cx, "enter");
    // The new field has the focus. The name is not valid.
    write(&mut cx, "port");
    press(&mut cx, "enter");
    assert!(focused(&mut cx).starts_with("Name"), "{}", focused(&mut cx));

    go(&mut cx, "/members");
    assert_eq!(path(&mut cx), "/services/auth/variables");
    reach(&mut cx, "Stay");
    press(&mut cx, "enter");
    assert_eq!(path(&mut cx), "/services/auth/variables");

    go(&mut cx, "/members");
    reach(&mut cx, "Leave");
    press(&mut cx, "enter");
    assert_eq!(path(&mut cx), "/members");
}

#[gpui_kit::test]
fn a_narrow_window_has_the_navigation_in_a_menu(cx: &mut TestAppContext) {
    let mut cx = open(cx, (390., 844.), "/", None);
    assert!(!has(&mut cx, "Link", "Backups"));
    reach(&mut cx, "Menu");
    press(&mut cx, "enter");
    reach(&mut cx, "Backups 90");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    assert_eq!(path(&mut cx), "/backups");
    assert!(!has(&mut cx, "Link", "Members"));
}

#[gpui_kit::test]
fn the_device_keeps_the_settings(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("admin-settings");
    std::fs::remove_dir_all(&folder).ok();
    let mut cx = open(cx, WIDE, "/services", Some(folder.clone()));
    press(&mut cx, "/");
    reach(&mut cx, "Columns");
    // Region is the second column.
    press(&mut cx, "enter down enter escape");
    wait(&mut cx, 1);
    assert!(!has(&mut cx, "ColumnHeader", "Region"));
    let saved = std::fs::read(folder.join("settings.json")).unwrap();
    let saved: Value = serde_json::from_slice(&saved).unwrap();
    let columns = saved["serviceColumns"].as_array().unwrap();
    assert!(!columns.contains(&"region".into()), "{columns:?}");

    act(&mut cx, |_, cx| {
        let options = Options {
            clock: Clock(None),
            folder: Some(folder),
            settings: Settings::default(),
        };
        admin::init(options, cx);
        let columns = &Store::get(cx).settings.service_columns;
        assert_eq!(columns.len(), 4);
    });
}

#[gpui_kit::test]
fn damaged_settings_stay_on_the_device(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("admin-damaged");
    std::fs::remove_dir_all(&folder).ok();
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("settings.json"), "{ damaged").unwrap();
    let mut cx = open(cx, WIDE, "/", Some(folder.clone()));
    let path = folder.join("settings.old.json");
    assert!(
        tree(&mut cx)
            .to_string()
            .contains(&path.display().to_string())
    );
    act(&mut cx, |_, cx| {
        Store::change_settings(cx, |settings| settings.delay = 0)
    });
    assert_eq!(std::fs::read_to_string(&path).unwrap(), "{ damaged");
    assert!(folder.join("settings.json").exists());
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
        ("/", "Overview"),
        ("/services", "Services"),
        ("/services/exports", "exports"),
        ("/services/exports/deployments", "exports"),
        ("/services/exports/deployments/75", "exports"),
        ("/services/exports/logs", "exports"),
        ("/services/exports/variables", "exports"),
        ("/services/exports/settings", "exports"),
        ("/backups", "Backups"),
        ("/members", "Members"),
        ("/members/access", "Access"),
        ("/account", "Account"),
        ("/missing", "Page not found"),
    ] {
        go(&mut cx, address);
        assert!(has(&mut cx, "Heading", heading), "{address}");
        check(&mut cx, address);
    }
    for (address, title) in [
        ("/services?dialog=add", "Add service"),
        ("/members?dialog=invite", "Invite members"),
        ("/backups?dialog=import", "Import backup"),
    ] {
        go(&mut cx, address);
        assert_eq!(names(&mut cx, "Dialog"), [title]);
        check(&mut cx, title);
        press(&mut cx, "escape");
        assert!(names(&mut cx, "Dialog").is_empty(), "{title}");
    }
    press(&mut cx, "mod-k");
    check(&mut cx, "the command palette");
}
