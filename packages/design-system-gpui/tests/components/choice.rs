use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Checkbox, CheckboxGroup, Choice, RadioGroup, SegmentedControl, ToggleGroup, ToggleGroupItem,
};
use gpui::{IntoElement as _, ParentElement as _, SharedString, TestAppContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, option, press, show};

type Log<T> = Rc<RefCell<Vec<T>>>;

#[gpui_kit::test]
fn a_click_and_space_change_a_checkbox(cx: &mut TestAppContext) {
    let changes: Log<bool> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            Checkbox::new("archived", "Include archived notes")
                .required(true)
                .on_checked_change(move |checked, _, _| changes.borrow_mut().push(checked))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("archived", cx));
    press(&mut cx, &["space"]);
    assert_eq!(*changes.borrow(), [true, false]);
    assert_eq!(labels(&mut cx, "CheckBox"), ["Include archived notes"]);
}

#[gpui_kit::test]
fn an_indeterminate_checkbox_is_mixed(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Checkbox::new("all", "All folders")
            .indeterminate(true)
            .into_any_element()
    });
    assert_eq!(nodes(&mut cx, "CheckBox")[0]["toggled"], "Mixed");
}

#[gpui_kit::test]
fn a_checkbox_group_collects_values(cx: &mut TestAppContext) {
    let changes: Log<Vec<SharedString>> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            CheckboxGroup::new("channels", "Notifications")
                .options([
                    Choice::new("email", "Email"),
                    Choice::new("push", "Push").disabled(true),
                    Choice::new("sms", "SMS"),
                ])
                .default_value(["email"])
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.to_vec()))
                .into_any_element()
        }
    });
    for value in ["sms", "push", "email"] {
        act(&mut cx, |window, cx| {
            window.click(option("channels", value), cx);
        });
    }
    assert_eq!(*changes.borrow(), [vec!["email", "sms"], vec!["sms"]]);
    assert_eq!(labels(&mut cx, "Group"), ["Notifications"]);
}

#[gpui_kit::test]
fn arrows_select_in_a_radio_group(cx: &mut TestAppContext) {
    let changes: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            div()
                .child(
                    RadioGroup::new("plan", "Plan")
                        .options([
                            Choice::new("free", "Free"),
                            Choice::new("team", "Team").disabled(true),
                            Choice::new("pro", "Pro"),
                        ])
                        .default_value("free")
                        .on_value_change(move |value, _, _| {
                            changes.borrow_mut().push(value.clone());
                        }),
                )
                .child(Checkbox::new("next", "Next"))
                .into_any_element()
        }
    });
    // Tab stops at the selected radio button, and then leaves the group.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Free");
    press(&mut cx, &["down"]);
    assert_eq!(focused(&mut cx), "Pro");
    press(&mut cx, &["down", "up", "tab"]);
    assert_eq!(focused(&mut cx), "Next");
    assert_eq!(*changes.borrow(), ["pro", "free", "pro"]);
    assert_eq!(labels(&mut cx, "RadioGroup"), ["Plan"]);
}

#[gpui_kit::test]
fn a_segmented_control_is_a_radio_group(cx: &mut TestAppContext) {
    let changes: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            SegmentedControl::new("view", "View")
                .label_hidden(true)
                .options([
                    ("list", "List"),
                    ("board", "Board"),
                    ("calendar", "Calendar"),
                ])
                .default_value("list")
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.clone()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab", "right", "right", "right"]);
    act(&mut cx, |window, cx| {
        window.click(option("view", "board"), cx);
    });
    assert_eq!(*changes.borrow(), ["board", "calendar", "list", "board"]);
    assert_eq!(labels(&mut cx, "RadioGroup"), ["View"]);
    assert_eq!(
        labels(&mut cx, "RadioButton"),
        ["Board", "Calendar", "List"]
    );
}

#[gpui_kit::test]
fn a_toggle_group_moves_with_arrows_and_presses_with_space(cx: &mut TestAppContext) {
    let changes: Log<Vec<SharedString>> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            ToggleGroup::new("format", "Text format")
                .multiple(true)
                .items([
                    ToggleGroupItem::new("bold", "Bold"),
                    ToggleGroupItem::new("italic", "Italic").disabled(true),
                    ToggleGroupItem::new("underline", "Underline"),
                ])
                .default_value(["bold"])
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.to_vec()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab", "right"]);
    assert_eq!(focused(&mut cx), "Underline");
    press(&mut cx, &["space", "home", "space"]);
    assert_eq!(focused(&mut cx), "Bold");
    assert_eq!(
        *changes.borrow(),
        [vec!["bold", "underline"], vec!["underline"]]
    );
    assert_eq!(labels(&mut cx, "Toolbar"), ["Text format"]);
}

#[gpui_kit::test]
fn a_toggle_group_without_multiple_has_one_value_or_none(cx: &mut TestAppContext) {
    let changes: Log<Vec<SharedString>> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            ToggleGroup::new("period", "Period")
                .items([("day", "Today"), ("week", "This week")])
                .default_value(["week"])
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.to_vec()))
                .into_any_element()
        }
    });
    for _ in 0..2 {
        act(&mut cx, |window, cx| {
            window.click(option("period", "day"), cx);
        });
    }
    assert_eq!(*changes.borrow(), [vec!["day"], vec![]]);
}
