use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    Button, CommandGroup, CommandItem, CommandPalette, Toast, ToastProvider, ToastViewport, Tone,
};
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, VisualTestContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, show, state};

type Events = Rc<RefCell<Vec<String>>>;

fn wait(cx: &mut VisualTestContext, milliseconds: u64) {
    cx.executor()
        .advance_clock(Duration::from_millis(milliseconds));
    act(cx, |_, _| ());
}

fn write(cx: &mut VisualTestContext, text: &str) {
    act(cx, |window, cx| window.input(text, cx));
}

/// The highlighted command. The text field keeps the focus.
fn active(cx: &mut VisualTestContext) -> String {
    let options = nodes(cx, "ListBoxOption");
    let active = options.iter().find(|node| node["selected"] == true);
    active.map_or_else(String::new, |node| node["label"].as_str().unwrap().into())
}

#[gpui_kit::test]
fn command_palette_finds_and_runs(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        let own = reported.clone();
        CommandPalette::new("palette")
            .trigger("Commands")
            .shortcut("mod+k")
            .group(CommandGroup::new(
                "Note",
                [
                    CommandItem::new("archive", "Archive").disabled(true),
                    CommandItem::new("new", "New note")
                        .keywords(["create"])
                        .on_select(move |_, _| own.borrow_mut().push("own".into())),
                    CommandItem::new("theme", "Theme").groups([CommandGroup::new(
                        "Themes",
                        [
                            CommandItem::new("light", "Light"),
                            CommandItem::new("dark", "Dark"),
                        ],
                    )]),
                ],
            ))
            .on_select(move |id, _, _| reported.borrow_mut().push(id.to_string()))
            .into_any_element()
    });
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Command palette"]);
    assert_eq!(focused(&mut cx), "Search commands");
    assert_eq!(active(&mut cx), "New note");
    // A disabled command is not in the order.
    press(&mut cx, &["down"]);
    assert_eq!(active(&mut cx), "Theme");
    press(&mut cx, &["down"]);
    assert_eq!(active(&mut cx), "New note");
    press(&mut cx, &["end"]);
    assert_eq!(active(&mut cx), "Theme");
    press(&mut cx, &["home"]);
    write(&mut cx, "create NOTE");
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["New note"]);
    press(&mut cx, &["enter"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(events.take(), ["own", "new"]);
    assert_eq!(focused(&mut cx), "Commands");
    // The keys open and close it.
    press(&mut cx, &["secondary-k"]);
    assert_eq!(focused(&mut cx), "Search commands");
    write(&mut cx, "nothing");
    assert_eq!(labels(&mut cx, "Status")[1], "No commands found");
    press(&mut cx, &["secondary-k", "secondary-k"]);
    // The text is empty again. Theme opens a page.
    press(&mut cx, &["up", "enter"]);
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Dark", "Light"]);
    press(&mut cx, &["backspace"]);
    assert_eq!(active(&mut cx), "Theme");
    press(&mut cx, &["enter", "down", "enter"]);
    assert_eq!(events.take(), ["dark"]);
    press(&mut cx, &["secondary-k", "escape"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(focused(&mut cx), "Commands");
}

#[gpui_kit::test]
fn command_palette_loads_results(cx: &mut TestAppContext) {
    let mut cx = show(cx, move |_, _| {
        CommandPalette::new("palette")
            .default_open(true)
            .loading_label("Loading people")
            .error_label("Could not load people")
            .search(|query, cx| {
                let timer = cx.background_executor().timer(Duration::from_millis(400));
                cx.spawn(async move |_| {
                    timer.await;
                    if query == "x" {
                        return Err(());
                    }
                    let people = [CommandItem::new("anna", "Anna Berg")];
                    Ok(vec![CommandGroup::new("People", people)])
                })
            })
            .into_any_element()
    });
    assert_eq!(focused(&mut cx), "Search commands");
    write(&mut cx, "an");
    assert!(labels(&mut cx, "Status").contains(&"Loading people".into()));
    wait(&mut cx, 200);
    wait(&mut cx, 400);
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Anna Berg"]);
    press(&mut cx, &["backspace", "backspace"]);
    write(&mut cx, "x");
    wait(&mut cx, 200);
    wait(&mut cx, 400);
    assert!(labels(&mut cx, "Status").contains(&"Could not load people".into()));
}

#[gpui_kit::test]
fn toasts_close_after_their_time(cx: &mut TestAppContext) {
    let (mut cx, toasts) = state(
        cx,
        |_, _| ToastProvider::new().limit(2),
        |toasts| {
            div()
                .child(Button::new("save", "Save"))
                .child(ToastViewport::new(toasts))
                .into_any_element()
        },
    );
    let add = |cx: &mut VisualTestContext, toast: Toast| {
        act(cx, |_, cx| {
            toasts.update(cx, |toasts, cx| toasts.show(toast, cx))
        })
    };
    add(&mut cx, Toast::new("One").description("First"));
    assert_eq!(labels(&mut cx, "Region"), ["Notifications"]);
    assert_eq!(labels(&mut cx, "Status"), ["One. First"]);
    add(&mut cx, Toast::new("Two").duration(Duration::ZERO));
    add(&mut cx, Toast::new("Three").tone(Tone::Danger));
    assert_eq!(labels(&mut cx, "Status"), ["Two"]);
    assert_eq!(labels(&mut cx, "Alert"), ["Three"]);
    wait(&mut cx, 5000);
    assert!(labels(&mut cx, "Alert").is_empty());
    assert_eq!(labels(&mut cx, "Status"), ["Two"]);

    // The focus keeps a toast and returns after the toast closed.
    let undone = Events::default();
    let reported = undone.clone();
    press(&mut cx, &["tab"]);
    let id = add(
        &mut cx,
        Toast::new("Archived").action("Undo", move |_, _| {
            reported.borrow_mut().push("undo".into());
        }),
    );
    press(&mut cx, &["tab", "tab", "tab"]);
    assert_eq!(focused(&mut cx), "Undo");
    wait(&mut cx, 5000);
    wait(&mut cx, 1000);
    assert_eq!(labels(&mut cx, "Status"), ["Archived", "Two"]);
    press(&mut cx, &["enter"]);
    assert_eq!(*undone.borrow(), ["undo"]);
    assert_eq!(labels(&mut cx, "Status"), ["Two"]);
    assert_eq!(focused(&mut cx), "Save");
    let changed = act(&mut cx, |_, cx| {
        toasts.update(cx, |toasts, cx| toasts.update(id, |toast| toast, cx))
    });
    assert!(!changed);
}

#[gpui_kit::test]
fn toast_follows_a_task(cx: &mut TestAppContext) {
    let (mut cx, toasts) = state(
        cx,
        |_, _| ToastProvider::new(),
        |toasts| ToastViewport::new(toasts).into_any_element(),
    );
    act(&mut cx, |_, cx| {
        let timer = cx.background_executor().timer(Duration::from_secs(10));
        let task = cx.spawn(async move |_| {
            timer.await;
            12
        });
        toasts.update(cx, |toasts, cx| {
            let done = |pages: &i32| Toast::new(format!("{pages} pages published"));
            toasts.follow(task, "Publishing", done, cx).detach();
        });
    });
    wait(&mut cx, 9000);
    assert_eq!(labels(&mut cx, "Status"), ["Publishing"]);
    wait(&mut cx, 1000);
    assert_eq!(labels(&mut cx, "Status"), ["12 pages published"]);
    wait(&mut cx, 5000);
    assert!(labels(&mut cx, "Status").is_empty());
}
