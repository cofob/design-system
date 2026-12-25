use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{Tree, TreeAction, TreeItem, TreePlace, move_tree_items};
use gpui::{IntoElement as _, SharedString, TestAppContext, point, px};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, option, press, settle, show};

type Events = Rc<RefCell<Vec<String>>>;

fn files() -> Vec<TreeItem> {
    vec![
        TreeItem::new("src", "src")
            .child(("app", "App.tsx"))
            .child(("main", "main.tsx")),
        TreeItem::new("docs", "docs").child(("guide", "guide.md")),
        ("readme", "readme.md").into(),
    ]
}

fn tree(events: &Events) -> Tree {
    let (values, opened, renamed, menus) = (
        events.clone(),
        events.clone(),
        events.clone(),
        events.clone(),
    );
    Tree::new("files", "Files")
        .items(files())
        .on_value_change(move |value, _, _| values.borrow_mut().push(value.join(" ")))
        .on_open(move |id, _, _| opened.borrow_mut().push(format!("open {id}")))
        .on_rename(move |id, label, _, _| renamed.borrow_mut().push(format!("{id}: {label}")))
        .on_item_context_menu(move |id, _, _, _| menus.borrow_mut().push(format!("menu {id}")))
}

#[gpui_kit::test]
fn the_arrow_keys_move_and_open(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| tree(&reported).into_any_element());
    assert_eq!(labels(&mut cx, "Tree"), ["Files"]);
    assert_eq!(labels(&mut cx, "TreeItem"), ["docs", "readme.md", "src"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "src");
    press(&mut cx, &["right"]);
    let src = nodes(&mut cx, "TreeItem")
        .into_iter()
        .find(|node| node["label"] == "src")
        .unwrap();
    assert_eq!(src["expanded"], true);
    press(&mut cx, &["right"]);
    assert_eq!(focused(&mut cx), "App.tsx");
    press(&mut cx, &["down", "down", "end"]);
    assert_eq!(focused(&mut cx), "readme.md");
    press(&mut cx, &["home", "left"]);
    assert_eq!(labels(&mut cx, "TreeItem"), ["docs", "readme.md", "src"]);
    press(&mut cx, &["*"]);
    assert_eq!(nodes(&mut cx, "TreeItem").len(), 6);
    // Left goes from an item to the item that contains it.
    press(&mut cx, &["down", "left"]);
    assert_eq!(focused(&mut cx), "src");
    press(&mut cx, &["g"]);
    assert_eq!(focused(&mut cx), "guide.md");
    press(&mut cx, &["enter", "shift-f10"]);
    let events = events.borrow();
    assert_eq!(events[events.len() - 2..], ["open guide", "menu guide"]);
}

#[gpui_kit::test]
fn the_mouse_selects_opens_and_shows_a_menu(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| tree(&reported).into_any_element());
    let readme = || option("files", "readme");
    act(&mut cx, |window, cx| window.click(readme(), cx));
    assert_eq!(*events.borrow(), ["readme"]);
    act(&mut cx, |window, cx| window.right_click(readme(), cx));
    assert_eq!(events.borrow().last().unwrap(), "menu readme");
    act(&mut cx, |window, cx| window.double_click(readme(), cx));
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "New name");
}

#[gpui_kit::test]
fn shift_and_the_arrow_keys_select_several_items(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        tree(&reported).multiple(true).into_any_element()
    });
    press(&mut cx, &["tab", "space", "shift-down", "shift-down"]);
    assert_eq!(events.borrow().last().unwrap(), "src docs readme");
}

#[gpui_kit::test]
fn f2_starts_an_input_for_a_new_name(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        tree(&reported).rename_label("New name").into_any_element()
    });
    press(&mut cx, &["tab", "end", "f2"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "New name");
    act(&mut cx, |window, cx| window.input("notes.md", cx));
    press(&mut cx, &["enter"]);
    assert_eq!(events.borrow().last().unwrap(), "readme: notes.md");
    assert_eq!(focused(&mut cx), "readme.md");
    let count = events.borrow().len();
    press(&mut cx, &["f2"]);
    settle(&mut cx);
    act(&mut cx, |window, cx| window.input("other.md", cx));
    press(&mut cx, &["escape"]);
    assert_eq!(events.borrow().len(), count);
    assert_eq!(focused(&mut cx), "readme.md");
}

#[gpui_kit::test]
fn alt_and_the_arrow_keys_move_items(cx: &mut TestAppContext) {
    let items = Rc::new(RefCell::new(files()));
    let state = items.clone();
    let mut cx = show(cx, move |_, _| {
        let current = state.borrow().clone();
        let state = state.clone();
        Tree::new("files", "Files")
            .items(current)
            .can_move(|change| change.place != TreePlace::Inside || &*change.target != "readme")
            .on_move(move |change, _, _| {
                let next = move_tree_items(&state.borrow(), change);
                *state.borrow_mut() = next;
            })
            .into_any_element()
    });
    let order = || {
        items
            .borrow()
            .iter()
            .map(|item| item.id.to_string())
            .collect::<Vec<_>>()
    };
    press(&mut cx, &["tab", "end", "alt-up"]);
    assert_eq!(order(), ["src", "readme", "docs"]);
    assert_eq!(focused(&mut cx), "readme.md");
    press(&mut cx, &["alt-right"]);
    assert_eq!(order(), ["src", "docs"]);
    assert_eq!(items.borrow()[0].children.len(), 3);
    assert_eq!(focused(&mut cx), "readme.md");
    press(&mut cx, &["alt-left"]);
    assert_eq!(order(), ["src", "readme", "docs"]);
}

#[gpui_kit::test]
fn the_mouse_moves_items(cx: &mut TestAppContext) {
    let moves = Events::default();
    let reported = moves.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Tree::new("files", "Files")
            .items(files())
            .on_move(move |change, _, _| {
                reported.borrow_mut().push(format!(
                    "{} {:?} {}",
                    change.ids.join(" "),
                    change.place,
                    change.target
                ));
            })
            .into_any_element()
    });
    act(&mut cx, |window, cx| {
        let place = |value| window.find(option("files", value)).bounds();
        let (from, to) = (place("readme"), place("src"));
        let top = to.center() - point(px(0.), to.size.height / 2. - px(2.));
        window.drag(from.center(), top, cx);
        window.drag(from.center(), to.center(), cx);
    });
    assert_eq!(*moves.borrow(), ["readme Before src", "readme Inside src"]);
}

#[gpui_kit::test]
fn the_buttons_of_a_row_are_in_the_tab_order(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Tree::new("layers", "Layers")
            .items([
                TreeItem::new("body", "Body").actions([TreeAction::new(
                    "Hide Body",
                    "<svg xmlns=\"http://www.w3.org/2000/svg\"/>",
                    move |_, _| reported.borrow_mut().push("hide".into()),
                )]),
                TreeItem::new("wheels", "Wheels").disabled(true),
            ])
            .into_any_element()
    });
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Hide Body");
    press(&mut cx, &["enter"]);
    assert_eq!(*events.borrow(), ["hide"]);
}

#[gpui_kit::test]
fn only_the_visible_items_of_a_long_tree_exist(cx: &mut TestAppContext) {
    let items: Rc<[TreeItem]> = (0..100)
        .map(|folder| {
            TreeItem::new(format!("{folder}"), format!("Folder {folder}")).children((0..100).map(
                |file| TreeItem::new(format!("{folder}-{file}"), format!("File {folder}-{file}")),
            ))
        })
        .collect::<Vec<_>>()
        .into();
    let expanded: Vec<SharedString> = (0..100).map(|folder| folder.to_string().into()).collect();
    let mut cx = show(cx, move |_, _| {
        Tree::new("files", "Files")
            .items(items.clone())
            .default_expanded(expanded.clone())
            .max_height(px(300.))
            .into_any_element()
    });
    assert!((3..40).contains(&nodes(&mut cx, "TreeItem").len()));
    press(&mut cx, &["tab", "end"]);
    assert_eq!(focused(&mut cx), "File 99-99");
    assert!(nodes(&mut cx, "TreeItem").len() < 40);
    press(&mut cx, &["home", "down"]);
    assert_eq!(focused(&mut cx), "File 0-0");
}
