use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    Button, ContextMenu, DropdownMenu, Link, MenuBar, MenuGroup, MenuItem, Table, TableCell,
    TableRow,
};
use gpui::{
    IntoElement as _, ParentElement as _, SharedString, Styled as _, TestAppContext,
    VisualTestContext, Window, div,
};
use gpui_kit::test::TestWindowExt as _;
use serde_json::Value;

use crate::common::{act, focused, labels, nodes, option, press, show};

type Events = Rc<RefCell<Vec<String>>>;

fn is_open(cx: &mut VisualTestContext) -> bool {
    !nodes(cx, "Menu").is_empty()
}

fn wait(cx: &mut VisualTestContext, milliseconds: u64) {
    cx.executor()
        .advance_clock(Duration::from_millis(milliseconds));
    act(cx, |_, _| ());
}

fn report(events: &Events) -> impl Fn(&SharedString, &mut Window, &mut gpui::App) + use<> {
    let events = events.clone();
    move |id, _, _| events.borrow_mut().push(id.to_string())
}

#[gpui_kit::test]
fn dropdown_menu_uses_the_keyboard(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        div()
            .flex()
            .child(
                DropdownMenu::new("menu", "File")
                    .item(
                        MenuGroup::new([
                            MenuItem::new("rename", "Rename").shortcut("F2"),
                            MenuItem::new("restore", "Restore").disabled(true),
                            MenuItem::new("size", "Size").checkbox(true).keep_open(true),
                        ])
                        .label("Edit"),
                    )
                    .item(
                        MenuItem::new("export", "Export")
                            .submenu([MenuItem::new("pdf", "PDF"), MenuItem::new("csv", "CSV")]),
                    )
                    .item(MenuItem::new("delete", "Delete").destructive(true))
                    .on_select(report(&reported)),
            )
            .child(Button::new("after", "After"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "Menu"), ["File"]);
    assert_eq!(labels(&mut cx, "Group"), ["Edit"]);
    assert_eq!(nodes(&mut cx, "MenuItemCheckBox")[0]["toggled"], "True");
    assert_eq!(focused(&mut cx), "Rename");
    // A disabled item is not in the order.
    press(&mut cx, &["down"]);
    assert_eq!(focused(&mut cx), "Size");
    press(&mut cx, &["space"]);
    assert!(is_open(&mut cx));
    press(&mut cx, &["end"]);
    assert_eq!(focused(&mut cx), "Delete");
    press(&mut cx, &["down"]);
    assert_eq!(focused(&mut cx), "Rename");
    press(&mut cx, &["up", "home", "e"]);
    assert_eq!(focused(&mut cx), "Export");
    press(&mut cx, &["right"]);
    assert_eq!(labels(&mut cx, "Menu"), ["Export", "File"]);
    assert_eq!(focused(&mut cx), "PDF");
    press(&mut cx, &["left"]);
    assert_eq!(labels(&mut cx, "Menu"), ["File"]);
    assert_eq!(focused(&mut cx), "Export");
    press(&mut cx, &["enter", "escape"]);
    assert_eq!(labels(&mut cx, "Menu"), ["File"]);
    press(&mut cx, &["right", "down", "enter"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "File");
    assert_eq!(events.take(), ["size", "csv"]);
    // The arrows open it with the first or the last item, and Tab goes to the next element.
    press(&mut cx, &["up"]);
    assert_eq!(focused(&mut cx), "Delete");
    press(&mut cx, &["tab"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "After");
    press(&mut cx, &["shift-tab", "down"]);
    assert_eq!(focused(&mut cx), "Rename");
    press(&mut cx, &["shift-f10", "escape"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "File");
}

#[gpui_kit::test]
fn pointer_opens_a_submenu(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        div()
            .flex()
            .child(
                DropdownMenu::new("menu", "Share")
                    .item(MenuItem::new("export", "Export").submenu([MenuItem::new("pdf", "PDF")]))
                    .item(MenuItem::new("print", "Print"))
                    .on_select(report(&reported)),
            )
            .into_any_element()
    });
    let hover = |cx: &mut VisualTestContext, item: &'static str| {
        act(cx, |window, cx| window.hover(option("menu", item), cx));
    };
    let click = |cx: &mut VisualTestContext, item: &'static str| {
        act(cx, |window, cx| window.click(option("menu", item), cx));
    };
    click(&mut cx, "trigger");
    hover(&mut cx, "export-item");
    assert_eq!(labels(&mut cx, "Menu"), ["Share"]);
    wait(&mut cx, 100);
    assert_eq!(labels(&mut cx, "Menu"), ["Export", "Share"]);
    // The click after that does not close it.
    click(&mut cx, "export-item");
    assert_eq!(labels(&mut cx, "Menu"), ["Export", "Share"]);
    hover(&mut cx, "print-item");
    wait(&mut cx, 400);
    assert_eq!(labels(&mut cx, "Menu"), ["Share"]);
    hover(&mut cx, "export-item");
    wait(&mut cx, 100);
    click(&mut cx, "pdf-item");
    assert!(!is_open(&mut cx));
    assert_eq!(*events.borrow(), ["pdf"]);
    // A click on the button closes the menu again.
    click(&mut cx, "trigger");
    assert!(is_open(&mut cx));
    click(&mut cx, "trigger");
    assert!(!is_open(&mut cx));
}

#[gpui_kit::test]
fn context_menu_opens_for_the_row(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let row = reported.clone();
        ContextMenu::new("menu", "File actions")
            .item(MenuItem::new("rename", "Rename"))
            .item(MenuItem::new("delete", "Delete").destructive(true))
            .on_select(report(&reported))
            .child(
                Table::new("files", "Files")
                    .column("File")
                    .rows(2, move |index, _, _| {
                        let name = ["report.pdf", "budget.csv"][index];
                        let row = row.clone();
                        TableRow::new()
                            .cell(TableCell::element(Link::new(name, name)))
                            .on_context_menu(move |_, _| row.borrow_mut().push(name.into()))
                    }),
            )
            .into_any_element()
    });
    act(&mut cx, |window, cx| window.right_click("budget.csv", cx));
    assert_eq!(labels(&mut cx, "Menu"), ["File actions"]);
    act(&mut cx, |window, cx| {
        window.click(option("menu", "rename-item"), cx);
    });
    assert!(!is_open(&mut cx));
    assert_eq!(events.take(), ["budget.csv", "rename"]);
    act(&mut cx, |window, cx| {
        window.blur(cx);
    });
    while focused(&mut cx) != "report.pdf" {
        press(&mut cx, &["tab"]);
    }
    press(&mut cx, &["shift-f10"]);
    assert_eq!(focused(&mut cx), "Rename");
    press(&mut cx, &["down", "enter"]);
    assert_eq!(events.take(), ["report.pdf", "delete"]);
    assert_eq!(focused(&mut cx), "report.pdf");
    press(&mut cx, &["menu", "escape"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "report.pdf");
}

// On macOS the menus are in the menu bar of the system.
#[cfg(not(target_os = "macos"))]
#[gpui_kit::test]
fn menu_bar_uses_the_keyboard(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        div()
            .child(
                MenuBar::new("bar", "Drawing")
                    .item(MenuItem::new("file", "File").submenu([
                        MenuItem::new("save", "Save"),
                        MenuItem::new("export", "Export").submenu([MenuItem::new("png", "PNG")]),
                    ]))
                    .item(
                        MenuItem::new("view", "View")
                            .submenu([MenuItem::new("grid", "Grid").checkbox(true)]),
                    )
                    .item(MenuItem::new("help", "Help"))
                    .on_select(report(&reported)),
            )
            .child(Button::new("after", "After"))
            .into_any_element()
    });
    let expanded = |cx: &mut VisualTestContext| {
        nodes(cx, "MenuItem")
            .iter()
            .filter(|node| node["expanded"] == true)
            .map(|node| node["label"].as_str().unwrap_or_default().to_string())
            .collect::<Vec<_>>()
    };
    press(&mut cx, &["tab"]);
    assert_eq!(labels(&mut cx, "MenuBar"), ["Drawing"]);
    assert_eq!(focused(&mut cx), "File");
    press(&mut cx, &["right", "right", "right"]);
    assert_eq!(focused(&mut cx), "File");
    press(&mut cx, &["down"]);
    assert_eq!(expanded(&mut cx), ["File"]);
    assert_eq!(focused(&mut cx), "Save");
    // Right opens the next menu of the bar.
    press(&mut cx, &["right"]);
    assert_eq!(expanded(&mut cx), ["View"]);
    assert_eq!(focused(&mut cx), "Grid");
    press(&mut cx, &["left", "up", "right"]);
    assert_eq!(focused(&mut cx), "PNG");
    press(&mut cx, &["escape", "escape"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "File");
    press(&mut cx, &["end", "enter"]);
    assert_eq!(events.take(), ["help"]);
    press(&mut cx, &["home", "enter", "enter"]);
    assert_eq!(events.take(), ["save"]);
    assert!(!is_open(&mut cx));
    press(&mut cx, &["enter", "tab"]);
    assert!(!is_open(&mut cx));
    assert_eq!(focused(&mut cx), "After");
    // While a menu is open, the pointer changes it.
    act(&mut cx, |window, cx| {
        window.click(option("bar", "file-item"), cx);
    });
    act(&mut cx, |window, cx| {
        window.hover(option("bar", "view-item"), cx);
    });
    assert_eq!(expanded(&mut cx), ["View"]);
    act(&mut cx, |window, cx| {
        window.click(option("bar", "grid-item"), cx);
    });
    assert_eq!(events.take(), ["grid"]);
    // The focus is again where it was before the click.
    assert_eq!(focused(&mut cx), "After");
    let bar: &Value = &nodes(&mut cx, "MenuBar")[0];
    assert_eq!(bar["label"], "Drawing");
}
