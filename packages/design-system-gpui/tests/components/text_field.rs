use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{TextField, TextFieldEvent, TextFieldState};
use gpui::{
    AppContext as _, Entity, IntoElement as _, ParentElement as _, TestAppContext,
    VisualTestContext, div,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, nodes, show};

type Shared = Rc<RefCell<Option<Entity<TextFieldState>>>>;

/// Shows one field. The state needs a window, so the first frame makes it.
fn field(
    cx: &mut TestAppContext,
    max_length: Option<usize>,
    build: impl Fn(TextField) -> TextField + 'static,
) -> (VisualTestContext, Entity<TextFieldState>) {
    let shared = Shared::default();
    let cx = show(cx, {
        let shared = shared.clone();
        move |window, cx| {
            let state = shared
                .borrow_mut()
                .get_or_insert_with(|| {
                    cx.new(|cx| {
                        let state = TextFieldState::new(window, cx);
                        match max_length {
                            Some(max_length) => state.max_length(max_length, cx),
                            None => state,
                        }
                    })
                })
                .clone();
            div()
                .child(build(TextField::new(&state)))
                .into_any_element()
        }
    });
    let state = shared.borrow().clone().unwrap();
    (cx, state)
}

fn value(cx: &mut VisualTestContext, state: &Entity<TextFieldState>) -> String {
    cx.update(|_, cx| state.read(cx).value(cx).to_string())
}

#[gpui_kit::test]
fn typing_changes_the_value_and_enter_submits(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, None, |field| field.label("Name"));
    let events = Rc::new(RefCell::new(Vec::new()));
    let _subscription = cx.update(|_, cx| {
        let events = events.clone();
        cx.subscribe(&state, move |_, event, _| events.borrow_mut().push(*event))
    });
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, cx| window.input("Ada", cx));
    act(&mut cx, |window, cx| window.press("enter", cx));
    assert_eq!(value(&mut cx, &state), "Ada");
    let events = events.borrow();
    assert_eq!(events.first(), Some(&TextFieldEvent::Focus));
    assert!(events.contains(&TextFieldEvent::Change));
    assert_eq!(events.last(), Some(&TextFieldEvent::Submit));
}

#[gpui_kit::test]
fn a_click_on_the_label_focuses_the_field(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, None, |field| field.label("Name"));
    let id = state.entity_id();
    act(&mut cx, |window, cx| {
        let frame = window.find(("text-field", id)).bounds();
        // The label is above the frame.
        let label = frame.origin + gpui::point(gpui::px(8.), gpui::px(-12.));
        window.drag(label, label, cx);
    });
    act(&mut cx, |window, cx| window.input("Ada", cx));
    assert_eq!(value(&mut cx, &state), "Ada");
}

#[gpui_kit::test]
fn the_field_has_a_longest_text(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, Some(3), |field| field.label("Code").show_count(true));
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, cx| window.input("12345", cx));
    assert_eq!(value(&mut cx, &state), "123");
}

#[gpui_kit::test]
fn a_disabled_field_does_not_change(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, None, |field| field.label("Name").disabled(true));
    let id = state.entity_id();
    act(&mut cx, |window, cx| window.click(("text-field", id), cx));
    cx.simulate_input("Ada");
    assert_eq!(value(&mut cx, &state), "");
}

#[gpui_kit::test]
fn screen_readers_get_the_name_the_value_and_the_messages(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, None, |field| {
        field
            .label("Website")
            .required(true)
            .placeholder("https://")
            .error(Some("Enter a full URL."))
    });
    act(&mut cx, |window, cx| {
        state.update(cx, |state, cx| state.set_value("example", window, cx));
    });
    let inputs = nodes(&mut cx, "TextInput");
    assert_eq!(inputs.len(), 1, "{inputs:#?}");
    assert_eq!(inputs[0]["label"], "Website, required, Enter a full URL.");
    assert_eq!(inputs[0]["value"], "example");
    assert_eq!(inputs[0]["placeholder"], "https://");
    let alerts = nodes(&mut cx, "Alert");
    assert_eq!(alerts[0]["label"], "Enter a full URL.", "{alerts:#?}");
}

#[gpui_kit::test]
fn a_read_only_field_can_be_copied_but_not_changed(cx: &mut TestAppContext) {
    let (mut cx, state) = field(cx, None, |field| field.label("Link").read_only(true));
    act(&mut cx, |window, cx| {
        state.update(cx, |state, cx| state.set_value("example", window, cx));
    });
    act(&mut cx, |window, cx| window.press("tab", cx));
    cx.simulate_input("Ada");
    act(&mut cx, |window, cx| {
        let keys = if cfg!(target_os = "macos") {
            ["cmd-a", "cmd-c"]
        } else {
            ["ctrl-a", "ctrl-c"]
        };
        for key in keys {
            window.press(key, cx);
        }
    });
    assert_eq!(value(&mut cx, &state), "example");
    let text = cx.update(|_, cx| cx.read_from_clipboard().and_then(|item| item.text()));
    assert_eq!(text.as_deref(), Some("example"));
}
