use std::{cell::Cell, rc::Rc};

use cofob_design_system::{RichTextEditor, RichTextFormat, RichTextToolbarItem, TextareaState};
use gpui::{ClipboardItem, Entity, IntoElement as _, TestAppContext, VisualTestContext};

use crate::common::{act, focused, labels, nodes, press, settle, state};

/// An editor with the caret at the end of the text.
fn editor(
    cx: &mut TestAppContext,
    text: &'static str,
    change: impl Fn(RichTextEditor) -> RichTextEditor + 'static,
) -> (VisualTestContext, Entity<TextareaState>) {
    let (mut cx, state) = state(
        cx,
        move |window, cx| TextareaState::new(window, cx).default_value(text, window, cx),
        move |state| change(RichTextEditor::new(state).label("Note")).into_any_element(),
    );
    act(&mut cx, |window, cx| {
        state.update(cx, |state, cx| state.focus(window, cx));
    });
    let end = if cfg!(target_os = "macos") {
        "cmd-down"
    } else {
        "ctrl-end"
    };
    press(&mut cx, &[end]);
    (cx, state)
}

fn value(cx: &mut VisualTestContext, state: &Entity<TextareaState>) -> String {
    cx.update(|_, cx| state.read(cx).value(cx).to_string())
}

/// The names of the pressed buttons.
fn pressed(cx: &mut VisualTestContext) -> Vec<String> {
    nodes(cx, "Button")
        .iter()
        .filter(|node| node["toggled"] == "True")
        .filter_map(|node| node["label"].as_str().map(Into::into))
        .collect()
}

#[gpui_kit::test]
fn the_toolbar_has_one_tab_stop(cx: &mut TestAppContext) {
    let (mut cx, _) = editor(cx, "", |editor| editor);
    assert_eq!(labels(&mut cx, "MultilineTextInput"), ["Note"]);
    assert_eq!(labels(&mut cx, "Toolbar"), ["Formatting"]);
    assert_eq!(
        labels(&mut cx, "Button"),
        [
            "Bold",
            "Bulleted list",
            "Code",
            "Italic",
            "Link",
            "Numbered list",
            "Redo",
            "Text style: Text",
            "Undo"
        ]
    );
    press(&mut cx, &["shift-tab"]);
    assert_eq!(focused(&mut cx), "Undo");
    for (key, name) in [
        ("right", "Redo"),
        ("right", "Text style: Text"),
        ("right", "Bold"),
        ("end", "Numbered list"),
        ("right", "Undo"),
        ("left", "Numbered list"),
        ("home", "Undo"),
        ("right", "Redo"),
    ] {
        press(&mut cx, &[key]);
        assert_eq!(focused(&mut cx), name);
    }
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Note");
    press(&mut cx, &["shift-tab"]);
    assert_eq!(focused(&mut cx), "Redo");
}

#[gpui_kit::test]
fn the_buttons_follow_the_caret(cx: &mut TestAppContext) {
    let (mut cx, _) = editor(cx, "- **a**", |editor| editor);
    assert_eq!(pressed(&mut cx), ["Bulleted list"]);
    press(&mut cx, &["left"]);
    assert_eq!(pressed(&mut cx), ["Bulleted list"]);
    press(&mut cx, &["left"]);
    let mut names = pressed(&mut cx);
    names.sort();
    assert_eq!(names, ["Bold", "Bulleted list"]);
}

#[gpui_kit::test]
fn a_button_adds_and_removes_a_format_in_one_step(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "one two", |editor| editor);
    press(&mut cx, &["shift-left", "shift-left", "shift-left"]);
    press(&mut cx, &["shift-tab", "right", "right", "right", "enter"]);
    assert_eq!(value(&mut cx, &state), "one **two**");
    assert_eq!(pressed(&mut cx), ["Bold"]);
    press(&mut cx, &["enter"]);
    assert_eq!(value(&mut cx, &state), "one two");
    press(&mut cx, &["enter", "home", "enter"]);
    assert_eq!(value(&mut cx, &state), "one two");
    press(&mut cx, &["right", "enter"]);
    assert_eq!(value(&mut cx, &state), "one **two**");
    press(&mut cx, &["tab", "secondary-z"]);
    assert_eq!(value(&mut cx, &state), "one two");
}

#[gpui_kit::test]
fn shortcuts_change_the_format(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "", |editor| editor);
    press(&mut cx, &["a"]);
    for (key, text) in [
        ("secondary-b", "**a**"),
        ("secondary-i", "*a*"),
        ("secondary-e", "`a`"),
    ] {
        press(&mut cx, &["secondary-a", key]);
        assert_eq!(value(&mut cx, &state), text);
        press(&mut cx, &[key]);
        assert_eq!(value(&mut cx, &state), "a");
    }
    for (key, text) in [
        ("secondary-shift-7", "1. a"),
        ("secondary-shift-8", "- a"),
        ("secondary-shift-8", "a"),
        ("secondary-&", "1. a"),
        ("secondary-*", "- a"),
    ] {
        press(&mut cx, &[key]);
        assert_eq!(value(&mut cx, &state), text);
    }
}

#[gpui_kit::test]
fn enter_continues_a_list_and_leaves_an_empty_item(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "1. a", |editor| editor);
    press(&mut cx, &["enter", "b", "enter"]);
    assert_eq!(value(&mut cx, &state), "1. a\n2. b\n3. ");
    press(&mut cx, &["enter", "c"]);
    assert_eq!(value(&mut cx, &state), "1. a\n2. b\n\nc");
    press(&mut cx, &["enter", "d"]);
    assert_eq!(value(&mut cx, &state), "1. a\n2. b\n\nc\nd");
}

#[gpui_kit::test]
fn a_paste_keeps_its_lines(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "- a ", |editor| editor);
    act(&mut cx, |_, cx| {
        cx.write_to_clipboard(ClipboardItem::new_string("**b**\n- c\n\n## d".into()));
    });
    press(&mut cx, &["secondary-v"]);
    assert_eq!(value(&mut cx, &state), "- a **b**\n- c\n\n## d");
    assert!(labels(&mut cx, "Button").contains(&"Text style: Heading 2".to_string()));
    press(&mut cx, &["secondary-z"]);
    assert_eq!(value(&mut cx, &state), "- a ");
}

#[gpui_kit::test]
fn the_menu_changes_a_line_to_a_heading(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "Plan", |editor| editor.heading_levels([2, 3]));
    press(&mut cx, &["shift-tab", "right", "right", "enter"]);
    settle(&mut cx);
    let items: Vec<String> = labels(&mut cx, "MenuItemRadio");
    assert_eq!(items, ["Heading 2", "Heading 3", "Text"]);
    press(&mut cx, &["down", "enter"]);
    settle(&mut cx);
    assert_eq!(value(&mut cx, &state), "## Plan");
    assert_eq!(focused(&mut cx), "Note");
    press(&mut cx, &["!"]);
    assert_eq!(value(&mut cx, &state), "## Plan!");
}

#[gpui_kit::test]
fn a_form_changes_a_link(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "guide", |editor| editor);
    press(&mut cx, &["secondary-a", "secondary-k"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "URL");
    assert_eq!(labels(&mut cx, "Dialog"), ["Link"]);
    cx.simulate_input("javascript:x");
    press(&mut cx, &["enter"]);
    assert_eq!(labels(&mut cx, "Alert"), ["Enter a valid URL."]);
    assert_eq!(value(&mut cx, &state), "guide");
    press(&mut cx, &["secondary-a"]);
    cx.simulate_input("example.com");
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    assert_eq!(value(&mut cx, &state), "[guide](https://example.com)");
    assert_eq!(focused(&mut cx), "Note");
    assert_eq!(pressed(&mut cx), ["Link"]);

    press(&mut cx, &["secondary-k"]);
    settle(&mut cx);
    let field = nodes(&mut cx, "TextInput");
    assert_eq!(field[0]["value"], "https://example.com");
    press(&mut cx, &["escape"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "Note");

    press(&mut cx, &["secondary-k"]);
    settle(&mut cx);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Remove");
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    assert_eq!(value(&mut cx, &state), "guide");
    assert_eq!(focused(&mut cx), "Note");
}

#[gpui_kit::test]
fn a_read_only_text_has_no_toolbar(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "- a", |editor| editor.read_only(true));
    assert!(nodes(&mut cx, "Toolbar").is_empty());
    press(
        &mut cx,
        &["secondary-a", "secondary-b", "secondary-k", "enter"],
    );
    assert_eq!(value(&mut cx, &state), "- a");
    assert!(nodes(&mut cx, "Dialog").is_empty());
}

#[gpui_kit::test]
fn a_disabled_text_does_not_change(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "a", |editor| editor.disabled(true));
    press(&mut cx, &["tab", "enter", "secondary-b"]);
    assert_eq!(value(&mut cx, &state), "a");
}

#[gpui_kit::test]
fn an_application_selects_the_formats_and_adds_buttons(cx: &mut TestAppContext) {
    let clicks = Rc::new(Cell::new(0));
    let (mut cx, state) = editor(cx, "a", {
        let clicks = clicks.clone();
        move |editor| {
            let clicks = clicks.clone();
            editor.formats([RichTextFormat::Italic]).toolbar([
                vec![RichTextFormat::Bold.into(), RichTextFormat::Italic.into()],
                vec![RichTextToolbarItem::button(
                    "Insert date",
                    "<svg/>",
                    move |_, _| {
                        clicks.set(clicks.get() + 1);
                    },
                )],
            ])
        }
    });
    assert_eq!(labels(&mut cx, "Button"), ["Insert date", "Italic"]);
    press(
        &mut cx,
        &["secondary-b", "secondary-k", "secondary-shift-8"],
    );
    assert_eq!(value(&mut cx, &state), "a");
    press(&mut cx, &["shift-tab", "end", "enter"]);
    assert_eq!(clicks.get(), 1);
}

#[gpui_kit::test]
fn an_editor_without_a_toolbar_keeps_the_shortcuts(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "a", |editor| editor.toolbar([]));
    assert!(nodes(&mut cx, "Toolbar").is_empty());
    press(&mut cx, &["secondary-a", "secondary-b"]);
    assert_eq!(value(&mut cx, &state), "**a**");
}

#[gpui_kit::test]
fn a_format_that_does_not_fit_changes_nothing(cx: &mut TestAppContext) {
    let (mut cx, state) = state(
        cx,
        |window, cx| {
            TextareaState::new(window, cx)
                .default_value("abc", window, cx)
                .max_length(6, cx)
        },
        |state| RichTextEditor::new(state).label("Note").into_any_element(),
    );
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Note");
    assert!(labels(&mut cx, "Label").contains(&"3 of 6 characters".to_string()));
    press(&mut cx, &["secondary-a", "secondary-b"]);
    assert_eq!(value(&mut cx, &state), "abc");
    press(&mut cx, &["secondary-i"]);
    assert_eq!(value(&mut cx, &state), "*abc*");
}
