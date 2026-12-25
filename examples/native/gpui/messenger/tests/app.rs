//! The messenger without a screen, a speaker, a microphone, and a network.

use std::{path::PathBuf, time::Duration};

use gpui::{
    AnyWindowHandle, App, AppContext as _, TestAppContext, VisualTestContext, Window,
    WindowOptions, px, size,
};
use gpui_kit::test::TestWindowExt as _;
use jiff::tz::TimeZone;
use messenger::{Main, Messenger, Options};
use serde_json::Value;

const WIDE: (f32, f32) = (1280., 820.);

fn open(
    cx: &mut TestAppContext,
    (width, height): (f32, f32),
    folder: Option<PathBuf>,
) -> VisualTestContext {
    cx.update(move |cx| {
        cofob_design_system::init(cx);
        cx.set_reduce_motion(true);
        let options = Options {
            now: || "2026-07-20T09:41:00Z".parse().unwrap(),
            time_zone: TimeZone::UTC,
            folder,
            devices: false,
        };
        messenger::init(options, cx);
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
    settle(&mut cx);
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

/// The texts of the last messages.
fn last_texts(cx: &mut VisualTestContext, chat: &str, count: usize) -> Vec<String> {
    cx.update(|_, cx| {
        let list = Messenger::get(cx).list(chat);
        let last = &list[list.len() - count..];
        let texts = last.iter().map(|message| message.content.text.clone());
        texts.map(|text| text.unwrap_or_default().into()).collect()
    })
}

#[gpui_kit::test]
fn the_last_chat_is_open_at_the_start(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, None);
    assert!(has(&mut cx, "Heading", "Ridge walk"));
    assert!(has(&mut cx, "ListBoxOption", "Ada Reyes"));
    assert!(has(&mut cx, "Group", "Information"));
}

#[gpui_kit::test]
fn the_keyboard_finds_a_chat_and_sends_a_message(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, None);
    press(&mut cx, "mod-k");
    write(&mut cx, "sam");
    reach(&mut cx, "Sam Oduya");
    press(&mut cx, "enter");
    assert!(has(&mut cx, "Heading", "Sam Oduya"));

    reach(&mut cx, "Message");
    write(&mut cx, "is it fast?");
    press(&mut cx, "enter");
    assert_eq!(last_texts(&mut cx, "sam", 1), ["is it fast?"]);

    // Sam reads the message and answers.
    wait(&mut cx, 6);
    let texts = last_texts(&mut cx, "sam", 2);
    assert_eq!(texts[0], "is it fast?");
    assert_ne!(texts[1], "");

    reach(&mut cx, "Message");
    press(&mut cx, "up");
    write(&mut cx, "!");
    press(&mut cx, "enter");
    assert_eq!(last_texts(&mut cx, "sam", 2)[0], "is it fast?!");
}

#[gpui_kit::test]
fn a_deleted_message_comes_back(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, None);
    let before = last_texts(&mut cx, "ridge", 1);
    reach(&mut cx, "Messages in Ridge walk");
    press(&mut cx, "up shift-f10");
    assert!(has(&mut cx, "MenuItem", "Delete"));
    // Delete is the last item.
    press(&mut cx, "up enter");
    assert_ne!(last_texts(&mut cx, "ridge", 1), before);
    reach(&mut cx, "Undo");
    press(&mut cx, "enter");
    assert_eq!(last_texts(&mut cx, "ridge", 1), before);
}

#[gpui_kit::test]
fn a_narrow_window_shows_the_list_or_a_chat(cx: &mut TestAppContext) {
    let mut cx = open(cx, (420., 800.), None);
    assert!(!has(&mut cx, "Heading", "Ridge walk"));
    reach(&mut cx, "Ridge walk");
    press(&mut cx, "down enter");
    assert!(has(&mut cx, "Heading", "Ada Reyes"));
    reach(&mut cx, "Information");
    press(&mut cx, "enter");
    assert_eq!(names(&mut cx, "Dialog"), ["Information"]);
    press(&mut cx, "escape");
    reach(&mut cx, "Back to chats");
    press(&mut cx, "enter");
    assert!(has(&mut cx, "ListBoxOption", "Ada Reyes"));
}

#[gpui_kit::test]
fn a_voice_message_needs_a_microphone(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, None);
    reach(&mut cx, "Voice message");
    press(&mut cx, "enter");
    assert!(has(&mut cx, "Status", "The microphone is not available."));
    press(&mut cx, "escape");
    assert!(has(&mut cx, "Button", "Voice message"));
}

#[gpui_kit::test]
fn the_device_keeps_the_messages(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("messenger-state");
    std::fs::remove_dir_all(&folder).ok();
    let state = folder.join("state.json");
    let mut cx = open(cx, WIDE, Some(folder.clone()));
    reach(&mut cx, "Message");
    write(&mut cx, "kept");
    press(&mut cx, "enter");
    wait(&mut cx, 1);
    let saved: Value = serde_json::from_slice(&std::fs::read(state).unwrap()).unwrap();
    // The first messages are not in the file.
    let changed = saved["changed"].as_object().unwrap();
    assert_eq!(changed.keys().collect::<Vec<_>>(), ["ridge"]);
    assert_eq!(changed["ridge"][0]["text"], "kept");

    let options = cx.update(|_, cx| Messenger::get(cx).options.clone());
    cx.update(|_, cx| messenger::init(options, cx));
    assert_eq!(last_texts(&mut cx, "ridge", 1), ["kept"]);
}

#[gpui_kit::test]
fn a_damaged_file_stays_on_the_device(cx: &mut TestAppContext) {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("messenger-damaged");
    std::fs::remove_dir_all(&folder).ok();
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("state.json"), "{ damaged").unwrap();
    let mut cx = open(cx, WIDE, Some(folder.clone()));
    let path = folder.join("state.old.json");
    assert!(
        tree(&mut cx)
            .to_string()
            .contains(&path.display().to_string())
    );
    assert_eq!(std::fs::read_to_string(&path).unwrap(), "{ damaged");
    // The next start reads the new state and leaves the old file.
    cx.update(|_, cx| assert!(Messenger::get(cx).save_now()));
    let options = cx.update(|_, cx| Messenger::get(cx).options.clone());
    cx.update(|_, cx| messenger::init(options, cx));
    assert_eq!(std::fs::read_to_string(&path).unwrap(), "{ damaged");
    assert!(!folder.join("state.old-2.json").exists());
}

/// Each control has a name, and each dialog opens.
#[gpui_kit::test]
fn everything_has_a_name(cx: &mut TestAppContext) {
    let mut cx = open(cx, WIDE, None);
    let check = |cx: &mut VisualTestContext, place: &str| {
        for _ in 0..40 {
            press(cx, "tab");
            assert_ne!(focused(cx), "", "{place}: the focus has no name");
        }
        for role in [
            "Button",
            "CheckBox",
            "Dialog",
            "Heading",
            "Image",
            "Link",
            "ListBox",
            "ListBoxOption",
            "MenuItem",
            "RadioButton",
            "SearchInput",
            "Switch",
            "Tab",
            "TextInput",
        ] {
            for name in names(cx, role) {
                assert!(!name.trim().is_empty(), "{place}: a {role} has no name");
            }
        }
    };
    for chat in [
        "ridge", "ada", "frontend", "boat", "trails", "saved", "priya", "releases",
    ] {
        act(&mut cx, |_, cx| {
            messenger::open_link(&format!("cofob-messenger://chat/{chat}"), cx);
        });
        settle(&mut cx);
        check(&mut cx, chat);
    }
    for (keys, title) in [("mod-n", "New chat"), ("mod-,", "Settings")] {
        press(&mut cx, keys);
        assert_eq!(names(&mut cx, "Dialog"), [title]);
        check(&mut cx, title);
        press(&mut cx, "escape");
        assert!(names(&mut cx, "Dialog").is_empty());
    }
    act(&mut cx, |_, cx| {
        messenger::open_link("cofob-messenger://chat/ada", cx)
    });
    reach(&mut cx, "Emoji and stickers");
    press(&mut cx, "enter");
    check(&mut cx, "Emoji");
}
