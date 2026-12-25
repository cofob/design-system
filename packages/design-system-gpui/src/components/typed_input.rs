//! A text input for a value, such as a number or a date, that a person types as text.

use std::rc::Rc;

use gpui::{
    App, AppContext as _, Context, ElementId, Entity, FocusHandle, Focusable as _,
    InteractiveElement as _, IntoElement, KeyDownEvent, KeyUpEvent, ParentElement as _, Role,
    SharedString, Styled as _, Subscription, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::input::{Escape, InputAccessibility, InputBase, InputEvent, InputState};

use crate::{
    components::{
        field::{FieldProps, control_box},
        text_field::editor_style,
    },
    theme::Theme,
};

/// What texts are a value.
pub(crate) trait Rules: Clone + 'static {
    type Value: Clone + PartialEq + 'static;

    fn text(&self, value: &Self::Value) -> String;

    /// The value of a text that the person still types, if it is already valid.
    fn read(&self, text: &str) -> Option<Self::Value>;

    /// The value of a finished text. Without one, the field shows its last value again.
    fn finish(&self, text: &str) -> Option<Self::Value>;

    /// The value after some steps up or down.
    fn step(&self, _: &Self::Value, _: f64) -> Option<Self::Value> {
        None
    }
}

pub(crate) type Handler<T> = Rc<dyn Fn(&T, &mut Window, &mut App)>;

/// A handler for each change, and one for the end of a change.
pub(crate) struct Handlers<T: ?Sized> {
    pub(crate) change: Option<Handler<T>>,
    pub(crate) commit: Option<Handler<T>>,
}

impl<T: ?Sized> Default for Handlers<T> {
    fn default() -> Self {
        Self {
            change: None,
            commit: None,
        }
    }
}

pub(crate) struct TypedInput<R: Rules> {
    pub(crate) input: Entity<InputState>,
    rules: R,
    value: R::Value,
    handlers: Handlers<R::Value>,
    /// The person typed a text that is not finished.
    typed: bool,
    /// The value before the change that is not finished.
    before: Option<R::Value>,
    _events: Subscription,
}

impl<R: Rules> TypedInput<R> {
    fn new(rules: R, value: R::Value, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let text = rules.text(&value);
        let input = cx.new(|cx| {
            let mut input = InputState::new(window, cx);
            input.set_value(text, window, cx);
            input
        });
        let events = cx.subscribe_in(&input, window, |state, _, event, window, cx| {
            match event {
                InputEvent::Change => {
                    state.typed = true;
                    if let Some(value) = state.rules.read(&state.text(cx)) {
                        state.report(value, window, cx);
                    }
                }
                InputEvent::PressEnter { .. } | InputEvent::Blur => {
                    state.settle(window, cx);
                    state.commit(window, cx);
                }
                InputEvent::Focus => {}
            }
            cx.notify();
        });
        Self {
            input,
            rules,
            value,
            handlers: Handlers::default(),
            typed: false,
            before: None,
            _events: events,
        }
    }

    pub(crate) fn value(&self) -> &R::Value {
        &self.value
    }

    fn text(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    fn write(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.typed = false;
        let text = self.rules.text(&self.value);
        self.input.update(cx, |input, cx| {
            if *input.value() != *text {
                input.set_value(text, window, cx);
            }
        });
    }

    fn report(&mut self, value: R::Value, window: &mut Window, cx: &mut Context<Self>) {
        if value == self.value {
            return;
        }
        let before = std::mem::replace(&mut self.value, value.clone());
        self.before.get_or_insert(before);
        if let Some(change) = self.handlers.change.clone() {
            change(&value, window, cx);
        }
        cx.notify();
    }

    /// Finishes the text.
    fn settle(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if !self.typed {
            return;
        }
        if let Some(value) = self.rules.finish(&self.text(cx)) {
            self.report(value, window, cx);
        }
        self.write(window, cx);
    }

    /// Changes the value without the keyboard.
    pub(crate) fn set(&mut self, value: R::Value, window: &mut Window, cx: &mut Context<Self>) {
        self.report(value, window, cx);
        self.write(window, cx);
    }

    /// Ends a change that can have several steps.
    pub(crate) fn commit(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if let Some(before) = self.before.take()
            && before != self.value
            && let Some(commit) = self.handlers.commit.clone()
        {
            commit(&self.value.clone(), window, cx);
        }
    }

    /// Moves the value. Returns whether it changed.
    pub(crate) fn step(&mut self, steps: f64, window: &mut Window, cx: &mut Context<Self>) -> bool {
        self.settle(window, cx);
        match self.rules.step(&self.value, steps) {
            Some(value) if value != self.value => {
                self.set(value, window, cx);
                true
            }
            _ => false,
        }
    }

    /// Finishes a change of the text, so that the next change starts from the value.
    pub(crate) fn finish(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.settle(window, cx);
        self.commit(window, cx);
    }
}

/// The state of a field. `value` is the value that the application sets.
pub(crate) fn typed_input<R: Rules>(
    id: &ElementId,
    rules: R,
    value: Option<R::Value>,
    default: R::Value,
    handlers: Handlers<R::Value>,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TypedInput<R>> {
    let state = window.use_keyed_state((id.clone(), "typed-input"), cx, |window, cx| {
        TypedInput::new(rules.clone(), value.clone().unwrap_or(default), window, cx)
    });
    state.update(cx, |state, cx| {
        state.rules = rules;
        state.handlers = handlers;
        if let Some(value) = value.filter(|value| *value != state.value) {
            state.value = value;
            state.before = None;
            state.write(window, cx);
        }
    });
    state
}

/// How a typed input looks and what a screen reader reads.
pub(crate) struct InputOptions {
    pub(crate) role: Role,
    pub(crate) name: SharedString,
    pub(crate) placeholder: SharedString,
    pub(crate) disabled: bool,
}

/// The box of a field and the text in it.
pub(crate) fn typed_control<R: Rules>(
    state: &Entity<TypedInput<R>>,
    props: &FieldProps,
    options: InputOptions,
    window: &mut Window,
    cx: &mut App,
) -> (InputBase, FocusHandle) {
    let theme = Theme::current(window, cx);
    let input = state.read(cx).input.clone();
    let disabled = options.disabled;
    input.update(cx, |input, cx| {
        input.set_disabled(disabled, cx);
        if *input.presentation().placeholder() != options.placeholder {
            input.set_placeholder(options.placeholder.clone(), window, cx);
        }
        input.set_editor_style(editor_style(&theme));
        input.set_accessibility(
            InputAccessibility::new(Some(options.role))
                .with_label(Some(options.name))
                .with_placeholder((!options.placeholder.is_empty()).then_some(options.placeholder)),
        );
    });
    let focus = input.focus_handle(cx);
    let frame = InputBase::new(("typed-input", input.entity_id()))
        .semantic_owner(input.entity_id())
        .disabled(disabled);
    let control = control_box(frame, props.size, props.is_invalid(), disabled, &theme);
    (control, focus)
}

/// Adds the keys of a typed input: the arrows change the value, and Escape brings the last value back.
pub(crate) fn typed_keys<R: Rules>(
    state: &Entity<TypedInput<R>>,
    disabled: bool,
    child: impl IntoElement,
) -> gpui::Div {
    div()
        .w_full()
        .when(!disabled, |this| {
            this.capture_action({
                let state = state.clone();
                move |_: &Escape, window, cx| {
                    state.update(cx, |state, cx| {
                        if state.typed {
                            // The same key must not also close a dialog around the field.
                            cx.stop_propagation();
                            state.write(window, cx);
                        }
                    });
                }
            })
            .on_key_down({
                let state = state.clone();
                move |event: &KeyDownEvent, window, cx| {
                    let Some(steps) = arrow(&event.keystroke) else {
                        return;
                    };
                    cx.stop_propagation();
                    state.update(cx, |state, cx| state.step(steps, window, cx));
                }
            })
            .on_key_up({
                let state = state.clone();
                // A held key is one change.
                move |event: &KeyUpEvent, window, cx| {
                    if matches!(event.keystroke.key.as_str(), "up" | "down") {
                        state.update(cx, |state, cx| state.commit(window, cx));
                    }
                }
            })
        })
        .child(child)
}

/// The steps for an arrow key: ten with Shift, a tenth with Alt.
fn arrow(keystroke: &gpui::Keystroke) -> Option<f64> {
    let modifiers = &keystroke.modifiers;
    let steps = match keystroke.key.as_str() {
        "up" => 1.,
        "down" => -1.,
        _ => return None,
    };
    (!modifiers.control && !modifiers.platform)
        .then(|| crate::number::scale_steps(steps, modifiers))
}
