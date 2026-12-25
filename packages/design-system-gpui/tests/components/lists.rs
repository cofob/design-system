use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    Choice, Combobox, ComboboxEvent, ComboboxState, Highlight, Icon, Listbox, ListboxItem,
    MenuItem, Select,
};
use gpui::{
    AnyElement, Entity, IntoElement as _, Modifiers, SharedString, TestAppContext,
    VisualTestContext,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, option, press, show, state};

type Log<T> = Rc<RefCell<Vec<T>>>;

fn select(changes: &Log<SharedString>) -> AnyElement {
    let changes = changes.clone();
    Select::new("region")
        .label("Region")
        .options([
            Choice::new("eu", "Europe").group("Near"),
            Choice::new("us", "North America").group("Far"),
            Choice::new("sa", "South America")
                .group("Far")
                .disabled(true),
            Choice::new("ap", "Asia Pacific").group("Far"),
        ])
        .on_value_change(move |value, _, _| changes.borrow_mut().push(value.clone()))
        .into_any_element()
}

fn value(cx: &mut VisualTestContext, role: &str) -> String {
    nodes(cx, role)[0]["value"]
        .as_str()
        .unwrap_or_default()
        .into()
}

#[gpui_kit::test]
fn the_keyboard_opens_a_select_and_chooses(cx: &mut TestAppContext) {
    let changes: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| select(&changes)
    });
    assert_eq!(value(&mut cx, "ComboBox"), "Europe");
    press(&mut cx, &["tab", "down"]);
    assert_eq!(labels(&mut cx, "ListBox"), ["Region"]);
    // The arrow that opens the list does not move.
    assert_eq!(focused(&mut cx), "Europe");
    press(&mut cx, &["down", "down"]);
    assert_eq!(focused(&mut cx), "Asia Pacific");
    press(&mut cx, &["enter"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
    assert_eq!(focused(&mut cx), "Region");
    assert_eq!(value(&mut cx, "ComboBox"), "Asia Pacific");

    press(&mut cx, &["space", "home", "escape"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
    assert_eq!(*changes.borrow(), ["ap"]);
}

#[gpui_kit::test]
fn letters_choose_in_a_select(cx: &mut TestAppContext) {
    let changes: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| select(&changes)
    });
    press(&mut cx, &["tab", "n"]);
    assert_eq!(*changes.borrow(), ["us"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
}

#[gpui_kit::test]
fn clicks_open_choose_and_close(cx: &mut TestAppContext) {
    let changes: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| select(&changes)
    });
    act(&mut cx, |window, cx| window.click("region", cx));
    assert_eq!(nodes(&mut cx, "ListBoxOption").len(), 4);
    act(&mut cx, |window, cx| window.click("region", cx));
    assert!(nodes(&mut cx, "ListBox").is_empty());
    act(&mut cx, |window, cx| window.click("region", cx));
    let list = || gpui::ElementId::from((gpui::ElementId::from("region"), "list"));
    act(&mut cx, |window, cx| window.click(option(list(), "us"), cx));
    assert!(nodes(&mut cx, "ListBox").is_empty());
    assert_eq!(*changes.borrow(), ["us"]);
    // Tab leaves an open list and closes it.
    press(&mut cx, &["space", "tab"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
}

fn combobox(
    cx: &mut TestAppContext,
    multiple: bool,
) -> (VisualTestContext, Entity<ComboboxState>, Log<ComboboxEvent>) {
    let (mut cx, state) = state(
        cx,
        move |window, cx| {
            let state = ComboboxState::new(window, cx).options([
                ("astro", "Astro"),
                ("react", "React"),
                ("svelte", "Svelte"),
            ]);
            if multiple { state.multiple() } else { state }
        },
        |state| {
            Combobox::new(state)
                .label("Framework")
                .clearable(true)
                .into_any_element()
        },
    );
    let events: Log<ComboboxEvent> = Rc::default();
    cx.update(|_, cx| {
        let events = events.clone();
        cx.subscribe(&state, move |_, event, _| events.borrow_mut().push(*event))
            .detach();
    });
    (cx, state, events)
}

#[gpui_kit::test]
fn typing_filters_and_enter_chooses(cx: &mut TestAppContext) {
    let (mut cx, state, events) = combobox(cx, false);
    press(&mut cx, &["tab"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
    cx.simulate_input("s");
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Astro", "Svelte"]);
    assert_eq!(labels(&mut cx, "Status"), ["2 results"]);
    press(&mut cx, &["down"]);
    assert_eq!(labels(&mut cx, "Status"), ["Svelte"]);
    press(&mut cx, &["enter"]);
    assert!(nodes(&mut cx, "ListBox").is_empty());
    cx.update(|_, cx| {
        assert_eq!(state.read(cx).value(), ["svelte"]);
        assert_eq!(state.read(cx).text(cx), "Svelte");
    });
    assert_eq!(
        *events.borrow(),
        [ComboboxEvent::Text, ComboboxEvent::Value]
    );
    assert_eq!(labels(&mut cx, "EditableComboBox"), ["Framework"]);

    // A text that is not an option goes away with the focus.
    cx.simulate_input("x");
    act(&mut cx, |_, _| {});
    press(&mut cx, &["escape", "tab", "tab"]);
    cx.update(|_, cx| assert_eq!(state.read(cx).text(cx), "Svelte"));
}

#[gpui_kit::test]
fn a_combobox_with_several_values_keeps_the_list_open(cx: &mut TestAppContext) {
    let (mut cx, state, _) = combobox(cx, true);
    press(&mut cx, &["tab", "down", "enter", "down", "enter"]);
    cx.update(|_, cx| assert_eq!(state.read(cx).value(), ["astro", "react"]));
    assert_eq!(labels(&mut cx, "ListBox"), ["Framework"]);
    assert_eq!(labels(&mut cx, "Status"), ["Added React"]);
    press(&mut cx, &["backspace"]);
    cx.update(|_, cx| assert_eq!(state.read(cx).value(), ["astro"]));
    assert_eq!(labels(&mut cx, "Status"), ["Removed React"]);
    assert_eq!(
        labels(&mut cx, "Button"),
        ["Clear Framework", "Remove Astro"]
    );
}

#[gpui_kit::test]
fn a_combobox_loads_options(cx: &mut TestAppContext) {
    let (mut cx, _) = state(
        cx,
        |window, cx| {
            ComboboxState::new(window, cx).load_options(|text, cx| {
                cx.spawn(async move |_| match text.as_ref() {
                    "ta" => Ok(vec![Choice::new("tallinn", "Tallinn")]),
                    _ => Err("Offline"),
                })
            })
        },
        |state| Combobox::new(state).label("City").into_any_element(),
    );
    press(&mut cx, &["tab"]);
    cx.simulate_input("ta");
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "Status"), ["Loading options"]);
    cx.executor().advance_clock(Duration::from_millis(300));
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Tallinn"]);
    cx.simulate_input("x");
    act(&mut cx, |_, _| {});
    cx.executor().advance_clock(Duration::from_millis(300));
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "Status"), ["Could not load the options"]);
}

#[gpui_kit::test]
fn the_selection_of_a_listbox_follows_the_keyboard(cx: &mut TestAppContext) {
    let changes: Log<Vec<SharedString>> = Rc::default();
    let opened: Log<SharedString> = Rc::default();
    let mut cx = show(cx, {
        let (changes, opened) = (changes.clone(), opened.clone());
        move |_, _| {
            let (changes, opened) = (changes.clone(), opened.clone());
            Listbox::new("reviewers", "Reviewers")
                .multiple(true)
                .items([
                    ListboxItem::new("mira", "Mira"),
                    ListboxItem::new("noor", "Noor"),
                    ListboxItem::new("sam", "Sam").disabled(true),
                    ListboxItem::new("tariq", "Tariq"),
                ])
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.to_vec()))
                .on_open(move |id, _, _| opened.borrow_mut().push(id.clone()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Mira");
    press(&mut cx, &["down", "shift-down", "shift-down"]);
    assert_eq!(focused(&mut cx), "Tariq");
    press(&mut cx, &["m", "enter", "secondary-a"]);
    assert_eq!(
        changes.take(),
        [
            vec!["noor"],
            vec!["noor", "tariq"],
            vec!["mira"],
            vec!["mira", "noor", "tariq"],
        ]
    );
    assert_eq!(opened.take(), ["mira"]);

    act(&mut cx, |window, cx| {
        window.click(option("reviewers", "sam"), cx);
        window.click(option("reviewers", "noor"), cx);
    });
    act(&mut cx, |window, cx| {
        window.click_with_modifiers(
            option("reviewers", "tariq"),
            Modifiers::secondary_key(cx),
            cx,
        );
    });
    act(&mut cx, |window, cx| {
        window.double_click(option("reviewers", "mira"), cx);
    });
    assert_eq!(
        *changes.borrow(),
        [vec!["noor"], vec!["noor", "tariq"], vec!["mira"]]
    );
    assert_eq!(*opened.borrow(), ["mira"]);
}

#[gpui_kit::test]
fn an_option_of_a_listbox_has_a_menu_and_opens_with_one_click(cx: &mut TestAppContext) {
    let log: Rc<RefCell<Vec<String>>> = Rc::default();
    let mut cx = show(cx, {
        let log = log.clone();
        move |_, _| {
            let (opened, chosen) = (log.clone(), log.clone());
            Listbox::new("chats", "Chats")
                .items([
                    ListboxItem::new("ada", "Ada")
                        .description(Highlight::new("Bring the map", "map"))
                        .meta("9:41")
                        .meta_icon(Icon::new("<svg/>"), "Read")
                        .trailing_label("Pinned"),
                    ListboxItem::new("leo", "Leo"),
                ])
                .open_on_click(true)
                .on_open(move |id, _, _| opened.borrow_mut().push(format!("open {id}")))
                .menu(|id, _| {
                    vec![
                        MenuItem::new("pin", format!("Pin {id}"))
                            .leading("📌")
                            .into(),
                    ]
                })
                .on_menu_select(move |id, item, _, _| {
                    chosen.borrow_mut().push(format!("{item} {id}"));
                })
                .into_any_element()
        }
    });
    assert_eq!(
        nodes(&mut cx, "ListBoxOption")
            .iter()
            .filter_map(|node| node["description"].as_str())
            .collect::<Vec<_>>(),
        ["Bring the map, Read, 9:41, Pinned"]
    );
    press(&mut cx, &["tab", "down", "shift-f10"]);
    assert_eq!(labels(&mut cx, "Menu"), ["Leo"]);
    assert_eq!(labels(&mut cx, "MenuItem"), ["Pin leo"]);
    press(&mut cx, &["enter"]);
    assert!(labels(&mut cx, "Menu").is_empty());
    act(&mut cx, |window, cx| {
        window.click(option("chats", "ada"), cx);
    });
    assert_eq!(*log.borrow(), ["pin leo", "open ada"]);
    // The focus came back to the list.
    press(&mut cx, &["down", "enter"]);
    assert_eq!(log.borrow().last().unwrap(), "open leo");
}
