use std::{cell::RefCell, rc::Rc, time::Duration};

use cofob_design_system::{
    ChatMessage, ChatMessageStatus, ChatMessageVariant, ChatThread, ChatThreadHandle, MenuItem,
    MessageComposer, MessageFile, MessageSuggestion, MessageSuggestions, TextMark, TextareaState,
    length,
};
use gpui::{
    ClipboardEntry, ClipboardItem, Entity, Image, ImageFormat, IntoElement as _,
    ParentElement as _, SharedString, Styled as _, TestAppContext, VisualTestContext, div,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, option, press, settle, show, state};

type Shared<T> = Rc<RefCell<T>>;

fn shared<T>(value: T) -> Shared<T> {
    Rc::new(RefCell::new(value))
}

fn message(number: usize) -> ChatMessage {
    ChatMessage::new(number.to_string(), "Ada").text(format!("Message {number}"))
}

/// A thread with a height of 300 pixels.
fn scrolling(
    cx: &mut TestAppContext,
    messages: &Shared<Rc<[ChatMessage]>>,
    change: impl Fn(ChatThread) -> ChatThread + 'static,
) -> VisualTestContext {
    let messages = messages.clone();
    let mut cx = show(cx, move |_, _| {
        let thread = ChatThread::new("thread", "Project")
            .messages(messages.borrow().clone())
            .scrollable(true)
            .max_height(length(300.));
        div()
            .w(length(500.))
            .child(change(thread))
            .into_any_element()
    });
    settle(&mut cx);
    cx
}

/// The numbers of the messages that render.
fn rendered(cx: &mut VisualTestContext) -> Vec<usize> {
    let mut numbers: Vec<usize> = labels(cx, "ListItem")
        .iter()
        .filter_map(|label| label.strip_prefix("Ada: Message ")?.parse().ok())
        .collect();
    numbers.sort_unstable();
    numbers
}

fn buttons(cx: &mut VisualTestContext) -> Vec<String> {
    labels(cx, "Button")
}

#[gpui_kit::test]
fn only_messages_near_the_view_render(cx: &mut TestAppContext) {
    let messages = shared((1..=10_000).map(message).collect::<Rc<[_]>>());
    let mut cx = scrolling(cx, &messages, |thread| thread);
    let numbers = rendered(&mut cx);
    assert_eq!(numbers.last(), Some(&10_000));
    assert!(numbers.len() < 40, "{} messages render", numbers.len());
    press(&mut cx, &["tab", "home"]);
    settle(&mut cx);
    let numbers = rendered(&mut cx);
    assert_eq!(numbers.first(), Some(&1));
    assert!(numbers.len() < 40, "{} messages render", numbers.len());
}

#[gpui_kit::test]
fn older_messages_keep_the_view(cx: &mut TestAppContext) {
    let messages = shared((101..=200).map(message).collect::<Rc<[_]>>());
    let loads = shared(0);
    let mut cx = scrolling(cx, &messages, {
        let loads = loads.clone();
        move |thread| {
            let loads = loads.clone();
            thread.on_load_older(move |_, _| *loads.borrow_mut() += 1)
        }
    });
    assert_eq!(*loads.borrow(), 0);
    press(&mut cx, &["tab", "home"]);
    settle(&mut cx);
    assert_eq!(*loads.borrow(), 1);
    assert_eq!(rendered(&mut cx).first(), Some(&101));
    let place = |cx: &mut VisualTestContext| {
        cx.update(|window, _| window.find(option("thread", "101")).bounds())
    };
    let before = place(&mut cx);
    *messages.borrow_mut() = (1..=200).map(message).collect();
    settle(&mut cx);
    // The first message of a group has more space above it, and message 101 is not the first one now.
    let after = place(&mut cx);
    assert!((after.bottom() - before.bottom()).abs() < gpui::px(40.));
    let numbers = rendered(&mut cx);
    assert!(numbers.contains(&101) && !numbers.contains(&1));
    assert_eq!(*loads.borrow(), 1);
}

#[gpui_kit::test]
fn a_thread_counts_new_messages_below_the_view(cx: &mut TestAppContext) {
    let messages = shared((1..=50).map(message).collect::<Rc<[_]>>());
    let mut cx = scrolling(cx, &messages, |thread| thread);
    // At the end, the thread follows.
    *messages.borrow_mut() = (1..=51).map(message).collect();
    settle(&mut cx);
    assert_eq!(rendered(&mut cx).last(), Some(&51));
    assert!(buttons(&mut cx).is_empty());

    press(&mut cx, &["tab", "home"]);
    settle(&mut cx);
    *messages.borrow_mut() = (1..=53).map(message).collect();
    settle(&mut cx);
    assert_eq!(rendered(&mut cx).first(), Some(&1));
    assert_eq!(buttons(&mut cx), ["New messages 2"]);
    let announced = labels(&mut cx, "Status");
    assert!(
        announced.contains(&"Ada: Message 52\nAda: Message 53".into()),
        "{announced:?}"
    );

    press(&mut cx, &["tab", "enter"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "Ada: Message 52");
    assert!(buttons(&mut cx).is_empty());

    // The own message goes to the end.
    press(&mut cx, &["shift-tab", "home"]);
    settle(&mut cx);
    let mut next: Vec<_> = (1..=53).map(message).collect();
    next.push(ChatMessage::new("own", "Jonas").text("Here").own(true));
    *messages.borrow_mut() = next.into();
    settle(&mut cx);
    assert!(labels(&mut cx, "ListItem").contains(&"Jonas: Here".into()));
}

#[gpui_kit::test]
fn a_thread_opens_at_the_first_new_message(cx: &mut TestAppContext) {
    let messages = shared((1..=100).map(message).collect::<Rc<[_]>>());
    let jumps = shared(0);
    let mut cx = scrolling(cx, &messages, {
        let jumps = jumps.clone();
        move |thread| {
            let jumps = jumps.clone();
            thread
                .unread_from("40")
                .on_jump_to_end(move |_, _| *jumps.borrow_mut() += 1)
        }
    });
    let numbers = rendered(&mut cx);
    assert!(numbers.contains(&39) && numbers.contains(&40) && !numbers.contains(&100));
    assert!(labels(&mut cx, "Label").contains(&"New messages".into()));
    assert_eq!(buttons(&mut cx), ["Latest messages"]);
    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(rendered(&mut cx).last(), Some(&100));
    assert_eq!(*jumps.borrow(), 1);
    assert!(buttons(&mut cx).is_empty());
}

#[gpui_kit::test]
fn arrow_keys_move_from_message_to_message(cx: &mut TestAppContext) {
    let mut list: Vec<_> = (1..=30).map(message).collect();
    list.insert(
        29,
        ChatMessage::new("event", "Ada")
            .text("Ada left")
            .variant(ChatMessageVariant::Event),
    );
    let messages = shared(Rc::from(list));
    let handle = ChatThreadHandle::new();
    let mut cx = scrolling(cx, &messages, {
        let handle = handle.clone();
        move |thread| thread.focusable_messages(true).track(&handle)
    });
    press(&mut cx, &["tab", "up"]);
    assert_eq!(focused(&mut cx), "Ada: Message 30");
    press(&mut cx, &["up", "up"]);
    assert_eq!(focused(&mut cx), "Ada: Message 28");
    press(&mut cx, &["down"]);
    assert_eq!(focused(&mut cx), "Ada: Message 29");

    assert!(act(&mut cx, |window, cx| handle.show_message("3", window, cx)));
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "Ada: Message 3");
    assert!(!act(&mut cx, |window, cx| handle.show_message("99", window, cx)));
}

#[gpui_kit::test]
fn a_person_selects_messages_and_sends_again(cx: &mut TestAppContext) {
    let selected = shared(vec![SharedString::from("1")]);
    let retried = shared(Vec::new());
    let mut cx = show(cx, {
        let (selected, retried) = (selected.clone(), retried.clone());
        move |_, _| {
            let (chosen, retried) = (selected.clone(), retried.clone());
            div()
                .child(
                    ChatThread::new("selection", "House")
                        .messages([message(1), message(2)])
                        .selected(selected.borrow().clone())
                        .on_selected_change(move |next, _, _| {
                            *chosen.borrow_mut() = next.to_vec();
                        }),
                )
                .child(
                    ChatThread::new("status", "Travel")
                        .messages([message(3).own(true).status(ChatMessageStatus::Failed)])
                        .typing(["Mira"])
                        .on_retry(move |message, _, _| {
                            retried.borrow_mut().push(message.id.clone());
                        }),
                )
                .into_any_element()
        }
    });
    settle(&mut cx);
    let boxes: Vec<_> = nodes(&mut cx, "CheckBox")
        .iter()
        .map(|node| node["toggled"] == "True")
        .collect();
    assert_eq!(boxes.iter().filter(|checked| **checked).count(), 1);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Select message: Ada");
    press(&mut cx, &["space"]);
    assert_eq!(*selected.borrow(), ["1", "2"]);
    // A click anywhere on the message.
    let bounds = cx.update(|window, _| window.find(option("selection", "1")).bounds());
    cx.simulate_click(bounds.center(), gpui::Modifiers::none());
    act(&mut cx, |_, _| {});
    assert_eq!(*selected.borrow(), ["2"]);

    let statuses = labels(&mut cx, "Status");
    assert!(statuses.contains(&"Not sent".into()) && statuses.contains(&"Mira is typing".into()));
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Retry");
    press(&mut cx, &["enter"]);
    assert_eq!(*retried.borrow(), ["3"]);
    assert_eq!(focused(&mut cx), "Ada: Message 3");
}

fn composer(
    cx: &mut TestAppContext,
    change: impl Fn(MessageComposer) -> MessageComposer + 'static,
) -> (VisualTestContext, Entity<TextareaState>) {
    let (mut cx, text) = state(cx, TextareaState::new, move |text| {
        div()
            .pt(length(300.))
            .child(change(MessageComposer::new(text)))
            .into_any_element()
    });
    press(&mut cx, &["tab"]);
    (cx, text)
}

fn value(cx: &mut VisualTestContext, text: &Entity<TextareaState>) -> SharedString {
    cx.update(|_, cx| text.read(cx).value(cx))
}

#[gpui_kit::test]
fn enter_sends_a_message(cx: &mut TestAppContext) {
    let sent = shared(Vec::new());
    let (mut cx, text) = composer(cx, {
        let sent = sent.clone();
        move |composer| {
            let sent = sent.clone();
            composer.on_send(move |text, _, _| sent.borrow_mut().push(text))
        }
    });
    assert_eq!(labels(&mut cx, "MultilineTextInput"), ["Message"]);
    press(&mut cx, &["enter"]);
    assert!(sent.borrow().is_empty());
    cx.simulate_input(" one");
    press(&mut cx, &["shift-enter"]);
    cx.simulate_input("two ");
    press(&mut cx, &["enter"]);
    assert_eq!(*sent.borrow(), ["one\ntwo"]);
    assert_eq!(value(&mut cx, &text), "");
    cx.simulate_input("three");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Send");
    press(&mut cx, &["enter"]);
    assert_eq!(sent.borrow().last().unwrap(), "three");
    assert_eq!(focused(&mut cx), "Message");
}

#[gpui_kit::test]
fn a_message_that_was_not_sent_stays(cx: &mut TestAppContext) {
    let sent = shared(0);
    let (mut cx, text) = composer(cx, {
        let sent = sent.clone();
        move |composer| {
            let sent = sent.clone();
            composer.on_send_async(move |_, _, cx| {
                *sent.borrow_mut() += 1;
                let result = *sent.borrow() > 1;
                cx.background_executor().spawn({
                    let timer = cx.background_executor().timer(Duration::from_secs(1));
                    async move {
                        timer.await;
                        result
                    }
                })
            })
        }
    });
    cx.simulate_input("one");
    press(&mut cx, &["enter"]);
    // Nothing changes while the message is on its way.
    cx.simulate_input("two");
    press(&mut cx, &["enter"]);
    assert_eq!(*sent.borrow(), 1);
    cx.executor().advance_clock(Duration::from_secs(2));
    act(&mut cx, |_, _| {});
    assert_eq!(value(&mut cx, &text), "one");
    press(&mut cx, &["enter"]);
    cx.executor().advance_clock(Duration::from_secs(2));
    act(&mut cx, |_, _| {});
    assert_eq!(*sent.borrow(), 2);
    assert_eq!(value(&mut cx, &text), "");
}

#[gpui_kit::test]
fn a_sign_opens_suggestions(cx: &mut TestAppContext) {
    let sent = shared(0);
    let (mut cx, text) = composer(cx, {
        let sent = sent.clone();
        move |composer| {
            let sent = sent.clone();
            composer
                .on_send(move |_, _, _| *sent.borrow_mut() += 1)
                .suggestions(MessageSuggestions::new("@", "People", |query| {
                    ["Ada", "Bo", "Anna"]
                        .into_iter()
                        .filter(|name| name.to_lowercase().starts_with(query))
                        .map(|name| MessageSuggestion::new(name.to_lowercase(), name))
                        .collect()
                }))
        }
    });
    cx.simulate_input("Hello @");
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "ListBox"), ["People"]);
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Ada", "Anna", "Bo"]);
    assert!(labels(&mut cx, "Status").contains(&"3 suggestions".into()));
    cx.simulate_input("a");
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "ListBoxOption"), ["Ada", "Anna"]);
    press(&mut cx, &["down"]);
    assert!(labels(&mut cx, "Status").contains(&"Anna".into()));
    press(&mut cx, &["enter"]);
    assert_eq!(value(&mut cx, &text), "Hello @Anna ");
    assert!(labels(&mut cx, "ListBox").is_empty());
    assert_eq!(*sent.borrow(), 0);

    cx.simulate_input("@b");
    act(&mut cx, |_, _| {});
    press(&mut cx, &["escape"]);
    assert!(labels(&mut cx, "ListBox").is_empty());
    press(&mut cx, &["enter"]);
    assert_eq!(*sent.borrow(), 1);
}

#[gpui_kit::test]
fn a_composer_takes_files_and_marks(cx: &mut TestAppContext) {
    let files = shared(Vec::new());
    let (mut cx, text) = composer(cx, {
        let files = files.clone();
        move |composer| {
            let files = files.clone();
            composer
                .formatting(true)
                .on_files(move |added, _, _| files.borrow_mut().extend(added))
        }
    });
    let image = Image::from_bytes(ImageFormat::Png, vec![1, 2, 3]);
    cx.write_to_clipboard(ClipboardItem {
        entries: vec![ClipboardEntry::Image(image.clone())],
    });
    press(&mut cx, &["secondary-v"]);
    assert_eq!(*files.borrow(), [MessageFile::Image(image)]);
    cx.write_to_clipboard(ClipboardItem::new_string("at ten".into()));
    press(&mut cx, &["secondary-v"]);
    assert_eq!(value(&mut cx, &text), "at ten");
    assert_eq!(files.borrow().len(), 1);

    press(&mut cx, &["shift-left", "shift-left", "shift-left"]);
    press(&mut cx, &["secondary-b"]);
    assert_eq!(value(&mut cx, &text), "at **ten**");
    press(&mut cx, &["secondary-i"]);
    assert_eq!(value(&mut cx, &text), "at ***ten***");
    press(&mut cx, &["secondary-b"]);
    assert_eq!(value(&mut cx, &text), "at *ten*");
    press(&mut cx, &["secondary-z", "secondary-z", "secondary-z"]);
    assert_eq!(value(&mut cx, &text), "at ten");
}

#[gpui_kit::test]
fn a_message_has_a_menu(cx: &mut TestAppContext) {
    let chosen = shared(Vec::new());
    let messages = shared((1..=5).map(message).collect::<Rc<[_]>>());
    let mut cx = scrolling(cx, &messages, {
        let chosen = chosen.clone();
        move |thread| {
            let chosen = chosen.clone();
            thread
                .focusable_messages(true)
                .menu(|message, _| match message.id.as_ref() {
                    "4" => Vec::new(),
                    _ => vec![MenuItem::new("reply", "Reply").into()],
                })
                .on_menu_select(move |message, item, _, _| {
                    chosen.borrow_mut().push(format!("{item} {}", message.id));
                })
        }
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Project");
    press(&mut cx, &["up"]);
    assert_eq!(focused(&mut cx), "Ada: Message 5");
    press(&mut cx, &["shift-f10"]);
    assert_eq!(labels(&mut cx, "MenuItem"), ["Reply"]);
    press(&mut cx, &["enter"]);
    assert_eq!(*chosen.borrow(), ["reply 5"]);
    assert_eq!(focused(&mut cx), "Ada: Message 5");
    // Without items there is no menu.
    press(&mut cx, &["up", "shift-f10"]);
    assert!(labels(&mut cx, "MenuItem").is_empty());
}

#[gpui_kit::test]
fn a_mark_comes_from_code(cx: &mut TestAppContext) {
    let (mut cx, input) = state(cx, TextareaState::new, |input| {
        MessageComposer::new(input).into_any_element()
    });
    act(&mut cx, |window, cx| {
        input.update(cx, |input, cx| input.set_value("ten", window, cx));
        input.update(cx, |input, cx| {
            input.select_all(window, cx);
            input.toggle_text_mark(TextMark::Bold, window, cx);
        });
    });
    let text = act(&mut cx, |_, cx| input.read(cx).value(cx));
    assert_eq!(text, "**ten**");
    assert_eq!(focused(&mut cx), "Message");

    act(&mut cx, |window, cx| {
        input.update(cx, |input, cx| {
            input.set_value("ten", window, cx);
            input.move_to_end(cx);
        });
    });
    press(&mut cx, &["s"]);
    let text = act(&mut cx, |_, cx| input.read(cx).value(cx));
    assert_eq!(text, "tens");
}

#[gpui_kit::test]
fn a_composer_gives_keys_that_it_does_not_need(cx: &mut TestAppContext) {
    let keys = shared(Vec::new());
    let (mut cx, input) = state(cx, TextareaState::new, {
        let keys = keys.clone();
        move |input| {
            let (up, escape) = (keys.clone(), keys.clone());
            MessageComposer::new(input)
                .on_arrow_up(move |_, _| up.borrow_mut().push("up"))
                .on_escape(move |_, _| escape.borrow_mut().push("escape"))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| {
        input.update(cx, |input, cx| input.focus(window, cx));
    });
    press(&mut cx, &["up", "a", "up", "escape"]);
    assert_eq!(*keys.borrow(), ["up", "escape"]);
}
