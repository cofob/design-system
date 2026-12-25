use std::{cell::RefCell, ops::Range, rc::Rc};

use gpui::{
    AppContext as _, Bounds, Context, ElementInputHandler, Entity, IntoElement, Render,
    TestAppContext, VisualTestContext, Window, WindowOptions,
};
use gpui_kit::test::{TestInput, TestWindowExt as _};

use crate::{RichTextEditor, TextareaState};

struct View(Entity<TextareaState>);

impl Render for View {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        RichTextEditor::new(&self.0).label("Note")
    }
}

/// An editor with a text, and the caret at the bar.
fn editor(cx: &mut TestAppContext, text: &str) -> (VisualTestContext, Entity<TextareaState>) {
    let caret = text.find('|').unwrap();
    let text = text.replace('|', "");
    let slot: Rc<RefCell<Option<Entity<TextareaState>>>> = Rc::default();
    let opened = slot.clone();
    cx.update(crate::init);
    cx.update(|cx| {
        crate::open_window(WindowOptions::default(), cx, move |window, cx| {
            let state = cx.new(|cx| TextareaState::new(window, cx).default_value(text, window, cx));
            *opened.borrow_mut() = Some(state.clone());
            cx.new(|_| View(state))
        })
        .detach();
    });
    cx.run_until_parked();
    let mut cx = VisualTestContext::from_window(cx.windows()[0], cx);
    let state = slot.take().unwrap();
    cx.update(|window, cx| {
        window.activate_window();
        state.focus(window, cx);
        select(&state, caret..caret, cx);
        window.render_frame(cx);
    });
    (cx, state)
}

trait Focus {
    fn focus(&self, window: &mut Window, cx: &mut gpui::App);
}

impl Focus for Entity<TextareaState> {
    fn focus(&self, window: &mut Window, cx: &mut gpui::App) {
        self.read(cx)
            .input
            .clone()
            .update(cx, |input, cx| input.focus(window, cx));
    }
}

fn select(state: &Entity<TextareaState>, range: Range<usize>, cx: &mut gpui::App) {
    state
        .read(cx)
        .input
        .clone()
        .update(cx, |input, cx| input.set_selected_range(range, cx));
}

/// The text with a bar at the caret.
fn text(cx: &mut VisualTestContext, state: &Entity<TextareaState>) -> String {
    cx.update(|_, cx| {
        let input = state.read(cx).input.read(cx);
        let mut text = input.value().to_string();
        text.insert(input.cursor(), '|');
        text
    })
}

fn compose(cx: &mut VisualTestContext, state: &Entity<TextareaState>, texts: &[&str]) {
    cx.update(|window, cx| {
        let input = state.read(cx).input.clone();
        let handler = ElementInputHandler::new(Bounds::default(), input);
        let mut method = TestInput::new(handler, window);
        for text in texts {
            let end = text.encode_utf16().count();
            method.compose_text(None, text, Some(end..end), cx);
        }
    });
}

fn commit(cx: &mut VisualTestContext, state: &Entity<TextareaState>, text: &str) {
    cx.update(|window, cx| {
        let input = state.read(cx).input.clone();
        let handler = ElementInputHandler::new(Bounds::default(), input);
        TestInput::new(handler, window).commit_text(text, cx);
    });
}

fn press(cx: &mut VisualTestContext, key: &str) {
    let key = if cfg!(target_os = "macos") {
        key.replace("secondary", "cmd")
    } else {
        key.replace("secondary", "ctrl")
    };
    cx.update(|window, cx| window.press(&key, cx));
    cx.run_until_parked();
}

#[gpui_kit::test]
fn an_input_method_composes_inside_of_marks(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "a **b|** c");
    compose(&mut cx, &state, &["n", "ni", "你"]);
    assert_eq!(text(&mut cx, &state), "a **b你|** c");
    // Formats and Enter wait until the person selects a text of the input method.
    press(&mut cx, "secondary-b");
    assert_eq!(text(&mut cx, &state), "a **b你|** c");
    commit(&mut cx, &state, "你好");
    assert_eq!(text(&mut cx, &state), "a **b你好|** c");
    press(&mut cx, "secondary-b");
    assert_eq!(text(&mut cx, &state), "a b你好| c");
}

#[gpui_kit::test]
fn an_input_method_replaces_a_mark(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "|a **b** c");
    // From the middle of the first mark to the letter after it.
    cx.update(|_, cx| select(&state, 3..5, cx));
    compose(&mut cx, &state, &["に", "にほ", "日本"]);
    assert_eq!(text(&mut cx, &state), "a *日本|** c");
    commit(&mut cx, &state, "日本");
    assert_eq!(text(&mut cx, &state), "a *日本|** c");
    press(&mut cx, "secondary-z");
    assert_eq!(text(&mut cx, &state).replace('|', ""), "a **b** c");
}

#[gpui_kit::test]
fn enter_ends_a_composition_and_not_the_line(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "- a|");
    compose(&mut cx, &state, &["に"]);
    let before = text(&mut cx, &state);
    press(&mut cx, "enter");
    assert!(!text(&mut cx, &state).contains("\n- "), "{before}");
}

/// The top and the height of each line, and the left side of each character of the last line.
fn places(cx: &mut VisualTestContext, state: &Entity<TextareaState>) -> (Vec<[f32; 2]>, Vec<f32>) {
    cx.update(|window, cx| {
        window.render_frame(cx);
        let input = state.read(cx).input.read(cx);
        let value = input.value();
        let mut start = 0;
        let mut lines = Vec::new();
        let mut last = Vec::new();
        for line in value.split('\n') {
            let bounds = input.range_to_bounds(&(start..start)).unwrap();
            lines.push([bounds.top().into(), bounds.size.height.into()]);
            last = (0..=line.len())
                .map(|at| {
                    let at = start + at;
                    f32::from(input.range_to_bounds(&(at..at)).unwrap().left())
                })
                .collect();
            start += line.len() + 1;
        }
        (lines, last)
    })
}

#[gpui_kit::test]
fn formats_do_not_move_the_lines(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "|# A\n\nplain\n**bold** *italic* `code`\nplain");
    let (with, _) = places(&mut cx, &state);
    cx.update(|window, cx| {
        state.update(cx, |state, cx| state.set_value("A\n\nB\nC\nD", window, cx));
    });
    let (without, _) = places(&mut cx, &state);
    assert_eq!(with, without);
}

#[gpui_kit::test]
fn typing_in_bold_text_keeps_the_text_before_the_caret(cx: &mut TestAppContext) {
    let (mut cx, state) = editor(cx, "a **bold|** c");
    let (_, before) = places(&mut cx, &state);
    commit(&mut cx, &state, "x");
    let (_, after) = places(&mut cx, &state);
    let caret = "a **bold".len();
    assert_eq!(before[..=caret], after[..=caret]);
    assert!(after[caret + 1] > after[caret]);
}
