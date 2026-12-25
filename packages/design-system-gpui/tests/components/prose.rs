use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    Code, CodeBlock, CodeFile, ContentsItem, ContentsTracker, Prose, ProseItem, ProseList,
    ProseText, ScrollArea, TableOfContents, TerminalCodeBlock, TerminalEntry, TextPart,
};
use gpui::{
    IntoElement as _, Modifiers, MouseButton, ParentElement as _, Styled as _, TestAppContext,
    VisualTestContext, div, point, px,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, settle, show};

fn clipboard(cx: &mut VisualTestContext) -> Option<String> {
    cx.update(|_, cx| cx.read_from_clipboard().and_then(|item| item.text()))
}

#[gpui_kit::test]
fn prose_gives_the_structure_of_the_text(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Prose::new("text")
            .heading(2, "Style guide")
            .paragraph(
                ProseText::new("Mark commands as ")
                    .child(Code::new("code"))
                    .child("."),
            )
            .list(
                ProseList::numbered()
                    .start(3)
                    .item("Write")
                    .item(ProseItem::new("Check").list(ProseList::bulleted().item("Links"))),
            )
            .list(
                ProseList::bulleted()
                    .item(ProseItem::new("Draft").task(true))
                    .item(ProseItem::new("Review").task(false)),
            )
            .quote("Name the source.")
            .table(
                "Commands",
                ["Command", "Result"],
                [["save", "Saves the file"]],
            )
            .terms([("Relay", "A server.")])
            .into_any_element()
    });
    settle(&mut cx);
    let heading = &nodes(&mut cx, "Heading")[0];
    assert_eq!(heading["label"], "Style guide");
    assert_eq!(heading["level"], 2);
    assert_eq!(labels(&mut cx, "Code"), ["code"]);
    assert_eq!(nodes(&mut cx, "List").len(), 3);
    assert_eq!(nodes(&mut cx, "ListItem").len(), 5);
    assert_eq!(nodes(&mut cx, "Blockquote").len(), 1);
    assert_eq!(labels(&mut cx, "Image"), ["Completed", "Not completed"]);
    let table = &nodes(&mut cx, "Table")[0];
    assert_eq!(table["label"], "Commands");
    assert_eq!(nodes(&mut cx, "ColumnHeader").len(), 2);
    assert_eq!(nodes(&mut cx, "Cell").len(), 2);
    assert_eq!(nodes(&mut cx, "Term").len(), 1);
    assert_eq!(nodes(&mut cx, "Definition").len(), 1);
}

#[gpui_kit::test]
fn a_person_can_select_and_copy_a_paragraph(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Prose::new("text")
            .paragraph(
                ProseText::new("The build has ")
                    .child(TextPart::new("two").strong())
                    .child(" steps."),
            )
            .into_any_element()
    });
    settle(&mut cx);
    cx.simulate_mouse_down(
        point(px(1.), px(8.)),
        MouseButton::Left,
        Modifiers::default(),
    );
    cx.simulate_mouse_move(
        point(px(500.), px(8.)),
        MouseButton::Left,
        Modifiers::default(),
    );
    cx.simulate_mouse_up(
        point(px(500.), px(8.)),
        MouseButton::Left,
        Modifiers::default(),
    );
    act(&mut cx, |_, _| {});
    let text = cx.update(gpui_kit::base::TextSelection::selected_text);
    assert_eq!(text, "The build has two steps.");
    press(&mut cx, &["secondary-c"]);
    assert_eq!(
        clipboard(&mut cx).as_deref(),
        Some("The build has two steps.")
    );
}

#[gpui_kit::test]
fn a_code_block_copies_its_code(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        CodeBlock::new("code", "npm ci\nnpm test")
            .title("Install")
            .copy_reset_after(Duration::from_secs(4))
            .into_any_element()
    });
    settle(&mut cx);
    let code = &nodes(&mut cx, "Group")[0];
    assert_eq!(code["label"], "Install");
    assert_eq!(code["value"], "npm ci\nnpm test");
    press(&mut cx, &["tab", "space"]);
    assert_eq!(clipboard(&mut cx).as_deref(), Some("npm ci\nnpm test"));
    assert_eq!(labels(&mut cx, "Status"), ["Copied to clipboard."]);
    cx.executor().advance_clock(Duration::from_secs(5));
    cx.run_until_parked();
    act(&mut cx, |_, _| {});
    assert!(nodes(&mut cx, "Status").is_empty());
}

#[gpui_kit::test]
fn the_files_of_a_code_block_are_tabs(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        CodeBlock::files(
            "files",
            [
                CodeFile::new("a.yaml", "port: 1"),
                CodeFile::new("b.yaml", "port: 2"),
            ],
        )
        .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Tab"), ["a.yaml", "b.yaml"]);
    press(&mut cx, &["tab", "right"]);
    assert_eq!(focused(&mut cx), "b.yaml");
    assert_eq!(nodes(&mut cx, "TabPanel")[0]["value"], "port: 2");
    press(&mut cx, &["home"]);
    assert_eq!(nodes(&mut cx, "TabPanel")[0]["value"], "port: 1");
    press(&mut cx, &["left", "tab", "space"]);
    assert_eq!(clipboard(&mut cx).as_deref(), Some("port: 2"));
}

#[gpui_kit::test]
fn long_code_scrolls_with_the_keyboard(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let code = |id: &'static str, length: usize| {
            CodeBlock::new(id, "x".repeat(length))
                .label(id)
                .copyable(false)
        };
        div()
            .w(px(300.))
            .child(code("short", 3))
            .child(code("long", 300))
            .into_any_element()
    });
    settle(&mut cx);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "long");
    press(&mut cx, &["right", "end", "home"]);
    assert_eq!(focused(&mut cx), "long");
}

#[gpui_kit::test]
fn a_terminal_block_copies_the_command(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        TerminalCodeBlock::new(
            "terminal",
            [
                TerminalEntry::new("git pull").output("\u{1b}[32mDone\u{1b}[0m"),
                TerminalEntry::new("npm ci").output(
                    "\u{1b}]8;;https://example.com/report\u{7}Open the report\u{1b}]8;;\u{7}",
                ),
            ],
        )
        .label("Build")
        .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Code"), ["git pull", "npm ci"]);
    assert_eq!(
        labels(&mut cx, "Group"),
        ["Command output 1", "Command output 2"]
    );
    assert_eq!(
        labels(&mut cx, "Link"),
        ["Open the report (opens in the browser)"]
    );
    let buttons = labels(&mut cx, "Button");
    assert_eq!(buttons.len(), 2);
    assert_ne!(buttons[0], buttons[1]);
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(clipboard(&mut cx).as_deref(), Some("git pull"));
}

#[gpui_kit::test]
fn contents_follow_the_scroll_position(cx: &mut TestAppContext) {
    let tracker = ContentsTracker::new();
    let changes: Rc<RefCell<Vec<Option<String>>>> = Rc::default();
    let mut cx = show(cx, {
        let (tracker, changes) = (tracker.clone(), changes.clone());
        move |_, _| {
            let changes = changes.clone();
            let mut text = Prose::new("text").tracker(&tracker);
            for id in ["one", "two", "three"] {
                text = text.section(id, 2, id).paragraph("word ".repeat(200));
            }
            div()
                .w(px(300.))
                .child(
                    TableOfContents::new(
                        "contents",
                        ["one", "two", "three"].map(|id| ContentsItem::new(id, id)),
                    )
                    .tracker(&tracker)
                    .on_active_change(move |id, _, _| {
                        changes
                            .borrow_mut()
                            .push(id.as_ref().map(ToString::to_string));
                    }),
                )
                .child(
                    div().h(px(200.)).child(
                        ScrollArea::new("area")
                            .track_scroll(tracker.scroll())
                            .child(text),
                    ),
                )
                .into_any_element()
        }
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Navigation"), ["On this page"]);
    assert_eq!(labels(&mut cx, "Link"), ["one", "three", "two"]);
    let last = || changes.borrow().last().cloned().flatten();
    assert_eq!(last().as_deref(), Some("one"));

    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "two");
    assert!(tracker.scroll().offset().y < px(0.));
    assert_eq!(last().as_deref(), Some("two"));

    act(&mut cx, |window, _| {
        tracker.scroll().set_offset(point(px(0.), px(0.)));
        window.refresh();
    });
    settle(&mut cx);
    assert_eq!(last().as_deref(), Some("one"));
}

#[gpui_kit::test]
fn contents_without_a_tracker_keep_the_selected_section(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        TableOfContents::new(
            "contents",
            [ContentsItem::new("a", "A").child(ContentsItem::new("b", "B"))],
        )
        .label("Report")
        .default_active_id("a")
        .into_any_element()
    });
    let id = ("contents", "b");
    act(&mut cx, |window, cx| {
        window.click(
            gpui::ElementId::from((gpui::ElementId::from(id.0), id.1)),
            cx,
        );
    });
    assert_eq!(focused(&mut cx), "B");
}
