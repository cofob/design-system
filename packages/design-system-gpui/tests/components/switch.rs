use std::{cell::RefCell, rc::Rc};

use cofob_design_system::Switch;
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, nodes, show};

#[gpui_kit::test]
fn a_click_and_space_change_the_switch(cx: &mut TestAppContext) {
    let changes = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            Switch::new("backup", "Daily backup")
                .on_checked_change(move |checked, _, _| changes.borrow_mut().push(checked))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("backup", cx));
    act(&mut cx, |window, _| {
        assert_eq!(window.find("backup").checked(), Some(true));
    });
    act(&mut cx, |window, cx| window.press("space", cx));
    act(&mut cx, |window, _| {
        assert_eq!(window.find("backup").checked(), Some(false));
    });
    assert_eq!(*changes.borrow(), [true, false]);
}

#[gpui_kit::test]
fn the_owner_controls_a_switch_with_a_value(cx: &mut TestAppContext) {
    let changes = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            Switch::new("backup", "Daily backup")
                .checked(false)
                .on_checked_change(move |checked, _, _| changes.borrow_mut().push(checked))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("backup", cx));
    act(&mut cx, |window, cx| window.click("backup", cx));
    assert_eq!(*changes.borrow(), [true, true]);
    act(&mut cx, |window, _| {
        assert_eq!(window.find("backup").checked(), Some(false));
    });
}

#[gpui_kit::test]
fn a_disabled_switch_does_not_change(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Switch::new("backup", "Daily backup")
            .default_checked(true)
            .disabled(true)
            .into_any_element()
    });
    act(&mut cx, |window, cx| window.click("backup", cx));
    act(&mut cx, |window, _| {
        assert_eq!(window.find("backup").checked(), Some(true));
    });
}

#[gpui_kit::test]
fn screen_readers_get_the_name_and_the_state(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                Switch::new("on", "On")
                    .default_checked(true)
                    .description("Runs at 03:00."),
            )
            .child(
                Switch::new("off", "Off")
                    .disabled(true)
                    .label_hidden(true)
                    .error(Some("Connect a disk.")),
            )
            .into_any_element()
    });
    let switches = nodes(&mut cx, "Switch");
    let switch = |name: &str| {
        switches
            .iter()
            .find(|node| node["label"] == name)
            .unwrap_or_else(|| panic!("no switch {name} in {switches:#?}"))
    };
    assert_eq!(switch("On")["toggled"], "True", "{switches:#?}");
    assert_eq!(switch("On")["description"], "Runs at 03:00.");
    assert_eq!(switch("Off")["toggled"], "False");
    act(&mut cx, |window, _| {
        assert_eq!(window.find("on").disabled(), None);
        assert_eq!(window.find("off").disabled(), Some(true));
    });
    let alerts = nodes(&mut cx, "Alert");
    assert_eq!(alerts[0]["label"], "Connect a disk.", "{alerts:#?}");
}
