use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Badge, Button, ButtonGroup, ColorMode, CopyButton, Icon, IconButton, Theme, ThemeToggle,
};
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, labels, nodes, show};

const SQUARE: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg>"#;

#[gpui_kit::test]
fn an_icon_button_has_a_name_a_badge_and_a_state(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(IconButton::new("bell", "Notifications").badge(Badge::Count(3)))
            .child(IconButton::new("messages", "Messages").badge(Badge::Dot))
            .child(
                IconButton::new("inbox", "Inbox")
                    .badge(Badge::Count(120))
                    .badge_label("120 unread"),
            )
            .child(IconButton::new("empty", "Empty").badge(Badge::Count(0)))
            .child(IconButton::new("pin", "Pin note").pressed(true))
            .into_any_element()
    });
    assert_eq!(
        labels(&mut cx, "Button"),
        [
            "Empty",
            "Inbox, 120 unread",
            "Messages, new",
            "Notifications, 3",
            "Pin note"
        ]
    );
    let buttons = nodes(&mut cx, "Button");
    let pin = buttons.iter().find(|node| node["label"] == "Pin note");
    assert_eq!(pin.unwrap()["toggled"], "True");
}

#[gpui_kit::test]
fn the_keyboard_reaches_and_presses_an_icon_button(cx: &mut TestAppContext) {
    let clicks = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, {
        let clicks = clicks.clone();
        move |_, _| {
            let button = |id: &'static str| {
                let clicks = clicks.clone();
                IconButton::new(id, id)
                    .icon(Icon::new(SQUARE))
                    .on_click(move |_, _, _| clicks.borrow_mut().push(id))
            };
            ButtonGroup::new("zoom", "Zoom")
                .vertical()
                .attached(true)
                .child(button("in"))
                .child(button("busy").loading(true))
                .child(button("off").disabled(true))
                .child(button("out"))
                .into_any_element()
        }
    });
    for key in ["tab", "enter", "tab", "space"] {
        act(&mut cx, |window, cx| window.press(key, cx));
    }
    act(&mut cx, |window, cx| window.click("busy", cx));
    act(&mut cx, |window, cx| window.click("off", cx));
    assert_eq!(*clicks.borrow(), ["in", "out"]);
    assert_eq!(labels(&mut cx, "Group"), ["Zoom"]);
}

#[gpui_kit::test]
fn attached_buttons_share_a_border(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        ButtonGroup::new("history", "History")
            .attached(true)
            .child(Button::new("undo", "Undo"))
            .child(Button::new("redo", "Redo"))
            .into_any_element()
    });
    act(&mut cx, |window, _| {
        let (undo, redo) = (window.find("undo").bounds(), window.find("redo").bounds());
        assert_eq!(undo.right() - redo.left(), gpui::px(1.));
    });
}

#[gpui_kit::test]
fn a_copy_button_copies_and_tells_it(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(CopyButton::new("copy", "npm install"))
            .child(
                CopyButton::new("off", "no")
                    .copy_label("Off")
                    .disabled(true),
            )
            .into_any_element()
    });
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, cx| window.press("enter", cx));
    let text = cx.update(|_, cx| cx.read_from_clipboard().and_then(|item| item.text()));
    assert_eq!(text.as_deref(), Some("npm install"));
    assert_eq!(labels(&mut cx, "Button"), ["Copied", "Off"]);
    assert_eq!(labels(&mut cx, "Status"), ["Copied to clipboard."]);
    act(&mut cx, |window, cx| window.click("off", cx));
    let text = cx.update(|_, cx| cx.read_from_clipboard().and_then(|item| item.text()));
    assert_eq!(text.as_deref(), Some("npm install"));
}

#[gpui_kit::test]
fn the_theme_toggle_goes_through_its_cycle(cx: &mut TestAppContext) {
    let modes = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, |_, _| ThemeToggle::new("theme").into_any_element());
    let _subscription = cx.update(|_, cx| {
        let modes = modes.clone();
        Theme::on_color_mode_change(cx, move |mode, _| modes.borrow_mut().push(mode))
    });
    assert_eq!(
        labels(&mut cx, "Button"),
        ["System theme. Switch to Light theme."]
    );
    act(&mut cx, |window, cx| window.press("tab", cx));
    for _ in 0..3 {
        act(&mut cx, |window, cx| window.press("enter", cx));
    }
    assert_eq!(
        *modes.borrow(),
        [ColorMode::Light, ColorMode::Dark, ColorMode::System]
    );
}
