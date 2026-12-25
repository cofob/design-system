use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    Button, ConfirmDialog, ConfirmOptions, DateField, Dialog, Drawer, DropdownMenu, MenuItem,
    Popover, Select, Side, Tooltip, close_dialog, confirm_dialog,
};
use gpui::{
    IntoElement as _, Modifiers, ParentElement as _, Styled as _, TestAppContext,
    VisualTestContext, div, point, px,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, option, press, show};

type Events = Rc<RefCell<Vec<String>>>;

fn is_open(cx: &mut VisualTestContext, role: &str) -> bool {
    !nodes(cx, role).is_empty()
}

fn wait(cx: &mut VisualTestContext, milliseconds: u64) {
    cx.executor()
        .advance_clock(Duration::from_millis(milliseconds));
    act(cx, |_, _| ());
}

fn click_at(cx: &mut VisualTestContext, x: f32, y: f32) {
    cx.simulate_click(point(px(x), px(y)), Modifiers::default());
    act(cx, |_, _| ());
}

#[gpui_kit::test]
fn dialog_keeps_and_returns_the_focus(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Button::new("before", "Before"))
            .child(
                Dialog::new("dialog", "Delete this project?")
                    .trigger("Delete project")
                    .description("You cannot undo this action.")
                    .footer(Button::new("cancel", "Cancel").on_click(close_dialog))
                    .child("All drafts are removed."),
            )
            .child(Button::new("after", "After"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Delete project");
    assert_eq!(
        nodes(&mut cx, "Button")
            .iter()
            .filter(|node| node["expanded"] == false)
            .count(),
        1
    );
    press(&mut cx, &["enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Delete this project?"]);
    assert_eq!(labels(&mut cx, "Heading"), ["Delete this project?"]);
    assert_eq!(focused(&mut cx), "Close dialog");
    // The focus stays in the dialog.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Cancel");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Close dialog");
    press(&mut cx, &["shift-tab"]);
    assert_eq!(focused(&mut cx), "Cancel");
    press(&mut cx, &["enter"]);
    assert!(!is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Delete project");
    press(&mut cx, &["space", "escape"]);
    assert!(!is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Delete project");
    // A click on the backdrop closes it.
    press(&mut cx, &["enter"]);
    assert!(is_open(&mut cx, "Dialog"));
    click_at(&mut cx, 5., 5.);
    assert!(!is_open(&mut cx, "Dialog"));
}

#[gpui_kit::test]
fn escape_closes_only_the_layer_at_the_top(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Dialog::new("outer", "Outer")
            .trigger("Open")
            .child(Popover::new("popover", "Details").child(Button::new("inside", "Inside")))
            .child(DropdownMenu::new("menu", "Actions").item(MenuItem::new("edit", "Edit")))
            .child(Dialog::new("inner", "Inner").trigger("Open inner"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter", "tab", "enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Details", "Outer"]);
    press(&mut cx, &["escape"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Outer"]);
    assert_eq!(focused(&mut cx), "Details");
    press(&mut cx, &["tab", "enter"]);
    assert!(is_open(&mut cx, "Menu"));
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "Menu"));
    assert_eq!(focused(&mut cx), "Actions");
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Inner", "Outer"]);
    press(&mut cx, &["escape"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Outer"]);
    assert_eq!(focused(&mut cx), "Open inner");
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Open");
}

#[gpui_kit::test]
fn controlled_dialog_follows_its_owner(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        // The owner keeps it open.
        Dialog::new("dialog", "Locked")
            .open(true)
            .on_open_change(move |open, _, _| reported.borrow_mut().push(open.to_string()))
            .into_any_element()
    });
    press(&mut cx, &["escape"]);
    assert_eq!(*events.borrow(), ["false"]);
    assert!(is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Close dialog");
}

#[gpui_kit::test]
fn drawer_is_at_its_side(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .size_full()
            .child(
                Drawer::new("left", "Left drawer")
                    .side(Side::Left)
                    .trigger("Left")
                    .child("Content"),
            )
            .child(
                Drawer::new("right", "Filters")
                    .trigger("Filters")
                    .footer(Button::new("show", "Show results").on_click(close_dialog)),
            )
            .into_any_element()
    });
    let close = |cx: &mut VisualTestContext| {
        cx.update(|window, _| (window.find("close").bounds(), window.viewport_size()))
    };
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Left drawer"]);
    assert_eq!(focused(&mut cx), "Close drawer");
    let (button, window) = close(&mut cx);
    assert!(button.right() < window.width * 0.6);
    press(&mut cx, &["escape", "tab", "enter"]);
    let (button, window) = close(&mut cx);
    assert!(button.right() > window.width - px(30.));
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Show results");
    press(&mut cx, &["enter"]);
    assert!(!is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Filters");
}

#[gpui_kit::test]
fn confirm_dialog_asks(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let (reported, slow, failed) = (reported.clone(), reported.clone(), reported.clone());
        div()
            .child(
                ConfirmDialog::new("delete", "Delete this project?")
                    .trigger("Delete")
                    .danger(true)
                    .on_confirm(move |_, _| reported.borrow_mut().push("deleted".into())),
            )
            .child(
                ConfirmDialog::new("restart", "Restart?")
                    .trigger("Restart")
                    .on_confirm_async(move |_, cx| {
                        let timer = cx.background_executor().timer(Duration::from_secs(1));
                        slow.borrow_mut().push("restart".into());
                        cx.spawn(async move |_| {
                            timer.await;
                            Ok(())
                        })
                    }),
            )
            .child(
                ConfirmDialog::new("transfer", "Transfer?")
                    .trigger("Transfer")
                    .on_confirm_async(move |_, cx| {
                        failed.borrow_mut().push("transfer".into());
                        cx.spawn(async move |_| Err("The new owner has no account.".into()))
                    }),
            )
            .into_any_element()
    });
    // The safe button has the focus first.
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "AlertDialog"), ["Delete this project?"]);
    assert_eq!(focused(&mut cx), "Cancel");
    click_at(&mut cx, 5., 5.);
    assert!(is_open(&mut cx, "AlertDialog"));
    press(&mut cx, &["enter"]);
    assert!(events.borrow().is_empty());
    assert_eq!(focused(&mut cx), "Delete");
    press(&mut cx, &["enter", "tab", "enter"]);
    assert_eq!(events.take(), ["deleted"]);
    assert!(!is_open(&mut cx, "AlertDialog"));
    // It stays while the action runs.
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(focused(&mut cx), "Confirm");
    press(&mut cx, &["enter", "escape"]);
    assert!(is_open(&mut cx, "AlertDialog"));
    wait(&mut cx, 1000);
    assert!(!is_open(&mut cx, "AlertDialog"));
    assert_eq!(focused(&mut cx), "Restart");
    // An error stays on the screen.
    press(&mut cx, &["tab", "enter", "enter"]);
    assert_eq!(labels(&mut cx, "Alert"), ["The new owner has no account."]);
    assert_eq!(focused(&mut cx), "Confirm");
    press(&mut cx, &["escape", "enter"]);
    assert!(is_open(&mut cx, "AlertDialog"));
    assert!(!is_open(&mut cx, "Alert"));
    assert_eq!(events.take(), ["restart", "transfer"]);
}

#[gpui_kit::test]
fn questions_from_code_wait_for_each_other(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Button::new("ask", "Ask")
            .on_click(move |_, window, cx| {
                for title in ["First?", "Second?"] {
                    let reported = reported.clone();
                    confirm_dialog(ConfirmOptions::new(title), window, cx, move |yes, _, _| {
                        reported.borrow_mut().push(format!("{title} {yes}"));
                    });
                }
            })
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "AlertDialog"), ["First?"]);
    press(&mut cx, &["enter"]);
    assert_eq!(labels(&mut cx, "AlertDialog"), ["Second?"]);
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "AlertDialog"));
    assert_eq!(*events.borrow(), ["First? true", "Second? false"]);
    assert_eq!(focused(&mut cx), "Ask");
}

#[gpui_kit::test]
fn popover_closes_when_the_focus_leaves(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .flex()
            .gap_2()
            .child(Popover::new("popover", "Share").child(Button::new("copy", "Copy link")))
            .child(Button::new("after", "After"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Share"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Copy link");
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "Dialog"));
    assert_eq!(focused(&mut cx), "Share");
    press(&mut cx, &["enter", "tab", "tab"]);
    assert!(!is_open(&mut cx, "Dialog"));
    // A click on the button opens and closes it.
    for open in [true, false] {
        act(&mut cx, |window, cx| {
            window.click(option("popover", "trigger"), cx);
        });
        assert_eq!(is_open(&mut cx, "Dialog"), open);
    }
    press(&mut cx, &["enter"]);
    assert!(is_open(&mut cx, "Dialog"));
    click_at(&mut cx, 500., 400.);
    assert!(!is_open(&mut cx, "Dialog"));
}

#[gpui_kit::test]
fn tooltip_opens_with_the_focus_and_after_the_delay(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .flex()
            .child(
                Tooltip::new(
                    "tooltip",
                    "Archived notes stay searchable",
                    Button::new("archive", "Archive"),
                )
                .delay(Duration::from_secs(2)),
            )
            .into_any_element()
    });
    let description = nodes(&mut cx, "Group")[0]["description"].clone();
    assert_eq!(description, "Archived notes stay searchable");
    let shown =
        |cx: &mut VisualTestContext| labels(cx, "Tooltip") == ["Archived notes stay searchable"];
    press(&mut cx, &["tab"]);
    assert!(shown(&mut cx));
    press(&mut cx, &["escape"]);
    assert!(!shown(&mut cx));
    act(&mut cx, |window, cx| window.hover("archive", cx));
    wait(&mut cx, 1000);
    assert!(!shown(&mut cx));
    wait(&mut cx, 1500);
    assert!(shown(&mut cx));
}

/// A text is not a control, so the keyboard needs the tooltip to stop at it.
#[gpui_kit::test]
fn the_keyboard_reaches_a_text_with_a_tooltip(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Tooltip::new("names", "auth, blog", "2").focusable("Services: 2"))
            .into_any_element()
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Services: 2");
    assert_eq!(labels(&mut cx, "Tooltip"), ["auth, blog"]);
}

#[gpui_kit::test]
fn escape_closes_the_popup_of_a_field_first(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Dialog::new("dialog", "Filters")
            .trigger("Open")
            .child(
                Select::new("select")
                    .label("Number")
                    .options([("1", "One")]),
            )
            .child(DateField::new("date").label("Date"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter", "tab", "enter"]);
    assert!(is_open(&mut cx, "ListBox"));
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "ListBox"));
    assert_eq!(labels(&mut cx, "Dialog"), ["Filters"]);
    while !is_open(&mut cx, "Grid") {
        press(&mut cx, &["tab", "alt-down"]);
    }
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "Grid"));
    assert!(is_open(&mut cx, "Dialog"));
    press(&mut cx, &["escape"]);
    assert!(!is_open(&mut cx, "Dialog"));
}
