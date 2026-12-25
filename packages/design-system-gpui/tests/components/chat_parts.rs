use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Attachment, AttachmentList, LinkPreview, MessageQuote, Poll, PollOption, Reaction, Reactions,
};
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, div};

use crate::common::{focused, labels, nodes, press, settle, show};

type Calls = Rc<RefCell<Vec<String>>>;

fn report(calls: &Calls, name: &'static str) -> impl Fn(&str) + Clone + use<> {
    let calls = calls.clone();
    move |value| calls.borrow_mut().push(format!("{name} {value}"))
}

#[gpui_kit::test]
fn a_quote_is_text_a_link_or_a_button(cx: &mut TestAppContext) {
    let calls = Calls::default();
    let mut cx = show(cx, {
        let calls = calls.clone();
        move |_, _| {
            let (select, remove) = (report(&calls, "select"), report(&calls, "remove"));
            div()
                .child(MessageQuote::new("text", "Ada", "One"))
                .child(MessageQuote::new("link", "Ada", "Two").href("https://example.com/"))
                .child(
                    MessageQuote::new("button", "Ada", "Three")
                        .on_select(move |_, _| select(""))
                        .on_remove(move |_, _| remove("")),
                )
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Blockquote"), ["Ada: One"]);
    assert_eq!(labels(&mut cx, "Link"), ["Ada: Two"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Ada: Two");
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(focused(&mut cx), "Ada: Three");
    press(&mut cx, &["tab", "space"]);
    assert_eq!(focused(&mut cx), "Remove quote");
    assert_eq!(*calls.borrow(), ["select ", "remove "]);
}

#[gpui_kit::test]
fn reactions_toggle(cx: &mut TestAppContext) {
    let calls = Calls::default();
    let mut cx = show(cx, {
        let calls = calls.clone();
        move |_, _| {
            let toggle = report(&calls, "toggle");
            div()
                .child(
                    Reactions::new(
                        "reactions",
                        [
                            Reaction::new("up", "Thumbs up", "👍", 3).selected(true),
                            Reaction::new("party", "Party", "🎉", 1),
                        ],
                    )
                    .on_toggle(move |id, _, _| toggle(id)),
                )
                .child(Reactions::new(
                    "read-only",
                    [Reaction::new("heart", "Heart", "❤️", 12)],
                ))
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Button"), ["Party 1", "Thumbs up 3"]);
    assert_eq!(labels(&mut cx, "ListItem").len(), 3);
    let buttons = nodes(&mut cx, "Button");
    assert_eq!(buttons[0]["toggled"], "True");
    assert_eq!(buttons[1]["toggled"], "False");
    press(&mut cx, &["tab", "tab", "enter"]);
    assert_eq!(*calls.borrow(), ["toggle party"]);
}

#[gpui_kit::test]
fn a_poll_takes_a_vote(cx: &mut TestAppContext) {
    let calls = Calls::default();
    let mut cx = show(cx, {
        let calls = calls.clone();
        move |_, _| {
            let change = report(&calls, "vote");
            Poll::new(
                "poll",
                "When do we meet?",
                [
                    PollOption::new("saturday", "Saturday", 4),
                    PollOption::new("sunday", "Sunday", 1),
                ],
            )
            .on_value_change(move |value, _, _| change(&value.join(",")))
            .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Status"), ["5 votes"]);
    assert_eq!(labels(&mut cx, "RadioGroup"), ["When do we meet?"]);
    // Without an answer, there is nothing to send.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Saturday");
    press(&mut cx, &["down"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "Sunday");
    press(&mut cx, &["tab", "enter"]);
    settle(&mut cx);
    assert_eq!(*calls.borrow(), ["vote sunday"]);
    assert_eq!(labels(&mut cx, "Status"), ["6 votes"]);
    assert_eq!(
        labels(&mut cx, "RadioButton"),
        ["Saturday, 67%", "Sunday, 33%"]
    );
    assert_eq!(focused(&mut cx), "Change vote");
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    assert_eq!(calls.borrow().last().unwrap(), "vote ");
    assert_eq!(focused(&mut cx), "Vote");
    assert_eq!(labels(&mut cx, "Status"), ["5 votes"]);
}

#[gpui_kit::test]
fn a_poll_has_several_answers(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                Poll::new(
                    "food",
                    "What do you bring?",
                    [
                        PollOption::new("bread", "Bread", 1),
                        PollOption::new("tea", "Tea", 0),
                    ],
                )
                .multiple(true),
            )
            .child(
                Poll::new(
                    "door",
                    "Which color?",
                    [PollOption::new("green", "Green", 9)],
                )
                .closed(true),
            )
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Status"), ["1 vote", "9 votes · Closed"]);
    assert_eq!(labels(&mut cx, "Button"), ["Vote"]);
    press(&mut cx, &["tab", "space", "tab", "space", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "CheckBox"), ["Bread, 67%", "Tea, 33%"]);
}

#[gpui_kit::test]
fn a_preview_is_one_link(cx: &mut TestAppContext) {
    let calls = Calls::default();
    let mut cx = show(cx, {
        let calls = calls.clone();
        move |_, _| {
            let click = report(&calls, "click");
            LinkPreview::new("preview", "Ten short walks")
                .description("Routes")
                .site("walks.example")
                .external(true)
                .on_click(move |_, _, _| click(""))
                .into_any_element()
        }
    });
    assert_eq!(
        labels(&mut cx, "Link"),
        ["Ten short walks, Routes, walks.example (opens in the browser)"]
    );
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(*calls.borrow(), ["click "]);
}

#[gpui_kit::test]
fn attachments_have_their_state(cx: &mut TestAppContext) {
    let calls = Calls::default();
    let mut cx = show(cx, {
        let calls = calls.clone();
        move |_, _| {
            let (remove, retry) = (report(&calls, "remove"), report(&calls, "retry"));
            AttachmentList::new(
                "files",
                [
                    Attachment::new("1", "Route.pdf")
                        .size(48_200)
                        .on_click(|_, _, _| {}),
                    Attachment::new("2", "Plan.zip").progress(40.),
                    Attachment::new("3", "Minutes.docx").error("There is no connection."),
                ],
            )
            .on_remove(move |id, _, _| remove(id))
            .on_retry(move |id, _, _| retry(id))
            .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "List"), ["Attachments"]);
    assert_eq!(labels(&mut cx, "Link"), ["Route.pdf"]);
    assert_eq!(labels(&mut cx, "Alert"), ["There is no connection."]);
    assert_eq!(nodes(&mut cx, "ProgressIndicator")[0]["value"], "40%");
    press(&mut cx, &["tab", "tab", "enter", "tab", "tab", "enter"]);
    assert_eq!(focused(&mut cx), "Retry Minutes.docx");
    assert_eq!(*calls.borrow(), ["remove 1", "retry 3"]);
}
