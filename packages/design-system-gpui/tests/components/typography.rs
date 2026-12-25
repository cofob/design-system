use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    BlueLine, Code, CodeCopyMode, Heading, Highlight, Link, LinkUnderline, Spinner, Text,
};
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, labels, nodes, show};

#[gpui_kit::test]
fn a_heading_has_a_name_and_a_level(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Heading::new("Notes on ").child(BlueLine::new("web design")))
            .child(Heading::new("Version 2.1").level(3))
            .into_any_element()
    });
    let headings = nodes(&mut cx, "Heading");
    let level = |name: &str| {
        let heading = headings.iter().find(|node| node["label"] == name);
        heading.unwrap_or_else(|| panic!("no {name} in {headings:#?}"))["level"].clone()
    };
    assert_eq!(level("Notes on web design"), 2);
    assert_eq!(level("Version 2.1"), 3);
}

#[gpui_kit::test]
fn a_text_exposes_each_of_its_parts(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                Text::new("Read the ")
                    .child(Link::new("guide", "installation guide"))
                    .child(" and run ")
                    .child(Code::new("npm ci"))
                    .child("."),
            )
            .child(Text::new(Highlight::new("Back up the server.", "back")))
            .into_any_element()
    });
    let texts = labels(&mut cx, "Label");
    for text in ["Read the ", " and run ", ".", "Back up the server."] {
        assert!(texts.iter().any(|label| label == text), "{text}: {texts:?}");
    }
    assert_eq!(labels(&mut cx, "Link"), ["installation guide"]);
    assert_eq!(labels(&mut cx, "Code"), ["npm ci"]);
}

#[gpui_kit::test]
fn a_link_opens_with_a_click_and_with_enter(cx: &mut TestAppContext) {
    let opened = Rc::new(RefCell::new(0));
    let mut cx = show(cx, {
        let opened = opened.clone();
        move |_, _| {
            let opened = opened.clone();
            div()
                .child(
                    Link::new("wcag", "WCAG 2.2")
                        .href("https://example.com/wcag")
                        .external(true)
                        .underline(LinkUnderline::Always),
                )
                .child(Link::new("about", "About").on_click(move |_, _, _| {
                    *opened.borrow_mut() += 1;
                }))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, cx| window.press("enter", cx));
    assert_eq!(cx.opened_url().as_deref(), Some("https://example.com/wcag"));
    act(&mut cx, |window, cx| window.click("about", cx));
    assert_eq!(*opened.borrow(), 1);
    assert_eq!(
        labels(&mut cx, "Link"),
        ["About", "WCAG 2.2 (opens in the browser)"]
    );
}

#[gpui_kit::test]
fn code_can_be_copied_with_the_keyboard(cx: &mut TestAppContext) {
    let changes = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            Code::new("4f1c2ab")
                .copyable("commit", CodeCopyMode::Hover)
                .copy_value("4f1c2ab9d07e")
                .on_copy_change(move |copied, _, _| changes.borrow_mut().push(copied))
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Button"), ["Copy 4f1c2ab"]);
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, cx| window.press("space", cx));
    let text = cx.update(|_, cx| cx.read_from_clipboard().and_then(|item| item.text()));
    assert_eq!(text.as_deref(), Some("4f1c2ab9d07e"));
    assert_eq!(labels(&mut cx, "Button"), ["Copied 4f1c2ab"]);
    assert_eq!(labels(&mut cx, "Status"), ["Copied"]);
    cx.executor()
        .advance_clock(std::time::Duration::from_secs(2));
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "Button"), ["Copy 4f1c2ab"]);
    assert_eq!(*changes.borrow(), [true, false]);
}

#[gpui_kit::test]
fn a_spinner_says_what_loads(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Spinner::new("total").label("Loading the total"))
            .child(Spinner::new("saving").decorative(true))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Status"), ["Loading the total"]);
}
