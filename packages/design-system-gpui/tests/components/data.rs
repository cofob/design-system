use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    ActionBar, Button, Highlight, List, ListItem, Log, LogLine, Panel, Splitter, SplitterPane,
    SplitterSize, StatusBar, Table, TableCheckbox, TableColumn, TableEmpty, TableRow,
    TableSelection, TableSkeleton, TableSort, TableSortHeader,
};
use gpui::{IntoElement as _, ParentElement as _, Styled as _, TestAppContext, div, point, px};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, show};

fn has(names: &[String], name: &str) -> bool {
    names.iter().any(|other| other == name)
}

#[gpui_kit::test]
fn bars_and_panels_have_names(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .size_full()
            .child(
                Panel::new("notes")
                    .title("Notes")
                    .description("3 notes")
                    .heading_level(3)
                    .footer(
                        StatusBar::new("state")
                            .label("State")
                            .item("Saved")
                            .end("Line 2"),
                    )
                    .child("Text"),
            )
            .child(ActionBar::new().action(Button::new("save", "Save")))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Group"), ["Notes", "State"]);
    assert_eq!(nodes(&mut cx, "Heading")[0]["level"], 3);
    assert_eq!(labels(&mut cx, "Label"), ["3 notes", "Line 2", "Saved"]);
    assert_eq!(labels(&mut cx, "Button"), ["Save"]);
}

#[gpui_kit::test]
fn the_keyboard_and_the_mouse_move_a_splitter(cx: &mut TestAppContext) {
    let sizes = Rc::new(RefCell::new((Vec::new(), Vec::new())));
    let reported = sizes.clone();
    let mut cx = show(cx, move |_, _| {
        let (changes, commits) = (reported.clone(), reported.clone());
        let size = |value: &std::collections::BTreeMap<_, _>| match value.get("list") {
            Some(SplitterSize::Pixels(size)) => *size,
            None => -1.,
            other => panic!("{other:?}"),
        };
        div()
            .w(px(400.))
            .h(px(100.))
            .child(
                Splitter::new("splitter")
                    .on_value_change(move |value, _, _| changes.borrow_mut().0.push(size(value)))
                    .on_value_commit(move |value, _, _| commits.borrow_mut().1.push(size(value)))
                    .pane(
                        SplitterPane::new("list", "List")
                            .label("List")
                            .size(100.)
                            .min(80.)
                            .max(200.),
                    )
                    .pane(SplitterPane::new("text", "Text").label("Text").min(100.)),
            )
            .into_any_element()
    });
    let line = nodes(&mut cx, "Splitter").remove(0);
    assert_eq!(line["label"], "List");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "List");
    press(&mut cx, &["right", "home", "end", "right", "left"]);
    assert_eq!(sizes.borrow().1, [116., 80., 200., 184.]);
    press(&mut cx, &["enter"]);
    assert_eq!(sizes.borrow().1.last(), Some(&-1.));

    sizes.borrow_mut().1.clear();
    act(&mut cx, |window, cx| {
        window.drag(point(px(100.), px(50.)), point(px(150.), px(50.)), cx);
    });
    let committed = sizes.borrow().1.clone();
    assert_eq!(committed.len(), 1);
    assert!((committed[0] - 150.).abs() <= 1., "{committed:?}");
}

#[gpui_kit::test]
fn a_table_sorts_with_the_keyboard(cx: &mut TestAppContext) {
    let sorts = Rc::new(RefCell::new(Vec::new()));
    let reported = sorts.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Table::new("files", "Files")
            .default_sort(TableSort::ascending("name"))
            .on_sort_change(move |sort, _, _| reported.borrow_mut().push(sort.clone()))
            .column(TableSortHeader::new("name", "Name").row_header())
            .column(TableSortHeader::new("size", "Size").numeric())
            .body([TableRow::new().cell("notes.md").cell("12 KB").current(true)])
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Table"), ["Files"]);
    assert_eq!(labels(&mut cx, "ColumnHeader"), ["Name", "Size"]);
    assert_eq!(nodes(&mut cx, "RowHeader").len(), 1);
    assert_eq!(nodes(&mut cx, "Cell").len(), 1);
    press(&mut cx, &["tab", "enter", "tab", "space", "space"]);
    assert_eq!(
        *sorts.borrow(),
        [
            TableSort::descending("name"),
            TableSort::ascending("size"),
            TableSort::descending("size"),
        ]
    );
}

#[gpui_kit::test]
fn a_checkbox_in_the_header_selects_all_rows(cx: &mut TestAppContext) {
    let selected = Rc::new(RefCell::new(Vec::new()));
    let reported = selected.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        TableSelection::new("selection", ["Ada", "Grace"])
            .on_value_change(move |value, _, _| *reported.borrow_mut() = value.to_vec())
            .child(
                Table::new("members", "Members")
                    .column(TableCheckbox::all("Select all"))
                    .column("Name")
                    .body(["Ada", "Grace", "Linus"].map(|name| {
                        TableRow::new()
                            .cell(
                                TableCheckbox::new(name, format!("Select {name}"))
                                    .disabled(name == "Linus"),
                            )
                            .cell(name)
                    })),
            )
            .into_any_element()
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Select all");
    press(&mut cx, &["space"]);
    assert_eq!(*selected.borrow(), ["Ada", "Grace"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Select Ada");
    press(&mut cx, &["space"]);
    assert_eq!(*selected.borrow(), ["Grace"]);
    let all = nodes(&mut cx, "CheckBox")
        .into_iter()
        .find(|node| node["label"] == "Select all")
        .unwrap();
    assert_eq!(all["toggled"], "Mixed");
    assert_eq!(labels(&mut cx, "Status"), ["Rows selected: 1"]);
    // The disabled row is not a tab stop.
    press(&mut cx, &["tab", "tab"]);
    assert_ne!(focused(&mut cx), "Select Linus");
}

#[gpui_kit::test]
fn a_table_shows_that_it_loads_or_is_empty(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let table = |id: &'static str| Table::new(id, id).column("Name").column("Size");
        div()
            .child(table("files").body(TableSkeleton::new().label("Loading files")))
            .child(table("users").body(TableEmpty::new("No users")))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Status"), ["Loading files"]);
    assert!(has(&labels(&mut cx, "Label"), "No users"));
}

#[gpui_kit::test]
fn only_the_visible_rows_of_a_long_table_exist(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Table::new("requests", "Requests")
            .max_height(px(300.))
            .column(TableColumn::new("Request").row_header())
            .column(TableColumn::new("Duration").numeric())
            .rows(10_000, |index, _, _| {
                TableRow::new()
                    .cell(format!("Request {}", index + 1))
                    .cell("12 ms")
            })
            .into_any_element()
    });
    assert!(nodes(&mut cx, "RowHeader").len() < 40);
    assert!(has(&labels(&mut cx, "Label"), "Request 1"));
    // The keyboard moves the rows.
    press(&mut cx, &["tab", "end"]);
    assert_eq!(focused(&mut cx), "Requests");
    let rows = labels(&mut cx, "Label");
    assert!(has(&rows, "Request 10000"), "{rows:?}");
    assert!(nodes(&mut cx, "RowHeader").len() < 40);
    press(&mut cx, &["home"]);
    assert!(has(&labels(&mut cx, "Label"), "Request 1"));
}

#[gpui_kit::test]
fn a_list_opens_an_item_with_the_keyboard(cx: &mut TestAppContext) {
    let opened = Rc::new(RefCell::new(Vec::new()));
    let reported = opened.clone();
    let mut cx = show(cx, move |_, _| {
        let (open, remove) = (reported.clone(), reported.clone());
        List::new("members")
            .label("Members")
            .items([
                ListItem::new("ada", Highlight::new("Ada", "ad"))
                    .on_click(move |_, _, _| open.borrow_mut().push("open"))
                    .trailing(cofob_design_system::TextPart::element(
                        "",
                        Button::new("remove", "Remove")
                            .on_click(move |_, _, _| remove.borrow_mut().push("remove")),
                    )),
                ListItem::new("alan", "Alan").description("Editor"),
            ])
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "List"), ["Members"]);
    let items = nodes(&mut cx, "ListItem");
    assert_eq!(items.len(), 2);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Ada");
    press(&mut cx, &["enter", "tab", "enter"]);
    act(&mut cx, |window, cx| window.click("remove", cx));
    assert_eq!(*opened.borrow(), ["open", "remove", "remove"]);
}

#[gpui_kit::test]
fn only_the_visible_items_of_a_long_list_exist(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        List::new("files")
            .label("Files")
            .max_height(px(300.))
            .rows(10_000, |index, _, _| {
                ListItem::new(("file", index), format!("File {}", index + 1))
            })
            .into_any_element()
    });
    let items = nodes(&mut cx, "ListItem");
    assert!((3..40).contains(&items.len()), "{}", items.len());
    assert_eq!(items[0]["size_of_set"], 10_000);
    press(&mut cx, &["tab", "end"]);
    assert!(has(&labels(&mut cx, "Label"), "File 10000"));
    assert!(nodes(&mut cx, "ListItem").len() < 40);
}

#[gpui_kit::test]
fn a_log_follows_new_lines(cx: &mut TestAppContext) {
    let count = Rc::new(RefCell::new(10_000));
    let lines = count.clone();
    let mut cx = show(cx, move |_, _| {
        Log::new("log", "Server log")
            .max_height(px(200.))
            .lines(
                (0..*lines.borrow())
                    .map(|id| LogLine::new(id, format!("Line {}", id + 1)))
                    .collect::<Vec<_>>(),
            )
            .into_any_element()
    });
    let set = |cx: &mut _, lines| {
        *count.borrow_mut() = lines;
        act(cx, |window, _| window.refresh());
    };
    assert_eq!(labels(&mut cx, "Log"), ["Server log"]);
    assert!(has(&labels(&mut cx, "ListItem"), "Line 10000"));
    assert!(nodes(&mut cx, "ListItem").len() < 40);
    set(&mut cx, 10_005);
    assert!(has(&labels(&mut cx, "ListItem"), "Line 10005"));
    // The place stays when the person reads older lines.
    press(&mut cx, &["tab", "home"]);
    assert_eq!(focused(&mut cx), "Server log");
    assert!(has(&labels(&mut cx, "ListItem"), "Line 1"));
    set(&mut cx, 10_010);
    assert!(has(&labels(&mut cx, "ListItem"), "Line 1"));
    press(&mut cx, &["end"]);
    set(&mut cx, 10_020);
    assert!(has(&labels(&mut cx, "ListItem"), "Line 10020"));
}
