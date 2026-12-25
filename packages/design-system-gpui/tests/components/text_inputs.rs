use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    PasswordInput, SearchField, TagsInput, TagsInputState, TextEvent, TextFieldState, Textarea,
    TextareaState,
};
use gpui::{
    AppContext as _, ClipboardItem, Entity, IntoElement as _, TestAppContext, VisualTestContext,
};

use crate::common::{act, labels, nodes, press, show};

fn state<T: 'static>(
    cx: &mut TestAppContext,
    new: impl FnOnce(&mut gpui::Window, &mut gpui::Context<T>) -> T,
    render: impl Fn(&Entity<T>) -> gpui::AnyElement + 'static,
) -> (VisualTestContext, Entity<T>) {
    let slot: Rc<RefCell<Option<Entity<T>>>> = Rc::default();
    let mut cx = show(cx, {
        let slot = slot.clone();
        move |_, _| match &*slot.borrow() {
            Some(state) => render(state),
            None => gpui::Empty.into_any_element(),
        }
    });
    let state = cx.update(|window, cx| cx.new(|cx| new(window, cx)));
    *slot.borrow_mut() = Some(state.clone());
    act(&mut cx, |window, _| window.refresh());
    (cx, state)
}

#[gpui_kit::test]
fn a_textarea_takes_lines_and_submits_with_the_shortcut(cx: &mut TestAppContext) {
    let (mut cx, state) = state(cx, TextareaState::new, |state| {
        Textarea::new(state).label("Comment").into_any_element()
    });
    let submits = Rc::new(RefCell::new(0));
    let _subscription = cx.update(|_, cx| {
        let submits = submits.clone();
        cx.subscribe(&state, move |_, event, _| {
            if *event == TextEvent::Submit {
                *submits.borrow_mut() += 1;
            }
        })
    });
    press(&mut cx, &["tab"]);
    cx.simulate_input("one");
    press(&mut cx, &["enter"]);
    cx.simulate_input("two");
    let value = cx.update(|_, cx| state.read(cx).value(cx));
    assert_eq!(value, "one\ntwo");
    press(&mut cx, &["secondary-enter"]);
    assert_eq!(*submits.borrow(), 1);
    assert_eq!(cx.update(|_, cx| state.read(cx).value(cx)), "one\ntwo");
    assert_eq!(labels(&mut cx, "MultilineTextInput"), ["Comment"]);
}

#[gpui_kit::test]
fn a_textarea_keeps_what_fits(cx: &mut TestAppContext) {
    let (mut cx, state) = state(
        cx,
        |window, cx| TextareaState::new(window, cx).max_length(5, cx),
        |state| {
            Textarea::new(state)
                .label("Summary")
                .show_count(true)
                .into_any_element()
        },
    );
    press(&mut cx, &["tab"]);
    cx.simulate_input("abcd");
    press(&mut cx, &["left", "left"]);
    cx.write_to_clipboard(ClipboardItem::new_string("123".into()));
    press(&mut cx, &["secondary-v"]);
    assert_eq!(cx.update(|_, cx| state.read(cx).value(cx)), "ab1cd");
    assert_eq!(labels(&mut cx, "Label"), ["5/5"]);
}

#[gpui_kit::test]
fn a_password_is_hidden_until_the_button_shows_it(cx: &mut TestAppContext) {
    let (mut cx, _) = state(
        cx,
        |window, cx| TextFieldState::new(window, cx).default_value("secret", window, cx),
        |state| {
            PasswordInput::new(state)
                .label("Password")
                .into_any_element()
        },
    );
    let input = nodes(&mut cx, "PasswordInput").remove(0);
    assert_eq!(input["label"], "Password");
    assert!(!input.to_string().contains("secret"), "{input}");
    press(&mut cx, &["tab", "tab", "space"]);
    let button = nodes(&mut cx, "Button").remove(0);
    assert_eq!(button["label"], "Show password");
    assert_eq!(button["toggled"], "True");
    assert_eq!(nodes(&mut cx, "PasswordInput")[0]["value"], "secret");
}

#[gpui_kit::test]
fn escape_and_the_button_clear_a_search(cx: &mut TestAppContext) {
    let (mut cx, state) = state(cx, TextFieldState::new, |state| {
        SearchField::new(state).label("Search").into_any_element()
    });
    assert!(labels(&mut cx, "Button").is_empty());
    press(&mut cx, &["tab"]);
    cx.simulate_input("mira");
    assert_eq!(labels(&mut cx, "SearchInput"), ["Search"]);
    assert_eq!(labels(&mut cx, "Button"), ["Clear search"]);
    press(&mut cx, &["escape"]);
    assert_eq!(cx.update(|_, cx| state.read(cx).value(cx)), "");
    cx.simulate_input("ada");
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(cx.update(|_, cx| state.read(cx).value(cx)), "");
    // The input has the focus again.
    cx.simulate_input("x");
    assert_eq!(cx.update(|_, cx| state.read(cx).value(cx)), "x");
}

fn values(cx: &mut VisualTestContext, state: &Entity<TagsInputState>) -> Vec<String> {
    cx.update(|_, cx| {
        let values = state.read(cx).value();
        values.iter().map(ToString::to_string).collect()
    })
}

#[gpui_kit::test]
fn tags_are_added_and_removed_with_the_keyboard(cx: &mut TestAppContext) {
    let (mut cx, state) = state(cx, TagsInputState::new, |state| {
        TagsInput::new(state).label("Topics").into_any_element()
    });
    press(&mut cx, &["tab"]);
    cx.simulate_input("Design");
    press(&mut cx, &["enter"]);
    cx.simulate_input("Code,Des");
    assert_eq!(values(&mut cx, &state), ["Design", "Code"]);
    assert_eq!(labels(&mut cx, "Status"), ["Added Code"]);
    press(
        &mut cx,
        &["backspace", "backspace", "backspace", "backspace"],
    );
    assert_eq!(values(&mut cx, &state), ["Design"]);
    assert_eq!(labels(&mut cx, "Status"), ["Removed Code"]);
    cx.simulate_input("Design,");
    assert_eq!(labels(&mut cx, "Status"), ["Design is already added"]);
    assert_eq!(labels(&mut cx, "Button"), ["Remove Design"]);
    press(&mut cx, &["shift-tab", "enter"]);
    assert!(values(&mut cx, &state).is_empty());
    cx.write_to_clipboard(ClipboardItem::new_string("a\nb\tc\n".into()));
    press(&mut cx, &["secondary-v"]);
    assert_eq!(values(&mut cx, &state), ["a", "b", "c"]);
}

#[gpui_kit::test]
fn tags_that_are_not_valid_stay_in_the_input(cx: &mut TestAppContext) {
    let (mut cx, state) = state(
        cx,
        |window, cx| {
            TagsInputState::new(window, cx)
                .max(2)
                .validate(|value| (!value.contains('@')).then(|| "No address.".into()))
        },
        |state| TagsInput::new(state).label("People").into_any_element(),
    );
    press(&mut cx, &["tab"]);
    cx.simulate_input("a@b,ada,");
    assert_eq!(values(&mut cx, &state), ["a@b"]);
    assert_eq!(labels(&mut cx, "Alert"), ["No address."]);
    let input = nodes(&mut cx, "TextInput").remove(0);
    assert_eq!(input["label"], "People, No address.");
    assert_eq!(input["value"], "ada");
    press(&mut cx, &["backspace", "backspace", "backspace"]);
    assert!(labels(&mut cx, "Alert").is_empty());
    cx.simulate_input("c@d,e@f,");
    assert_eq!(values(&mut cx, &state), ["a@b", "c@d"]);
    assert_eq!(labels(&mut cx, "Alert"), ["Add no more than 2."]);
}
