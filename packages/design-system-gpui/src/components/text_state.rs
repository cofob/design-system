//! The text of a text input.

use gpui::{
    App, AppContext as _, Context, Entity, EventEmitter, FocusHandle, Focusable, SharedString,
    Subscription, Window,
};
use gpui_kit::base::input;

/// What happened in a text input.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TextEvent {
    Change,
    /// Enter was pressed, or Ctrl+Enter in a [`crate::Textarea`].
    Submit,
    Focus,
    Blur,
}

macro_rules! text_state {
    ($(#[$doc:meta])* $name:ident $input:ty, submits_on_enter: $enter:literal) => {
        $(#[$doc])*
        pub struct $name {
            pub(crate) input: Entity<$input>,
            pub(crate) max_length: Option<usize>,
            _events: Subscription,
        }

        impl EventEmitter<TextEvent> for $name {}

        impl $name {
            pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
                let input = cx.new(|cx| <$input>::new(window, cx));
                let events = cx.subscribe_in(&input, window, |state, _, event, window, cx| {
                    if matches!(event, input::InputEvent::Change) {
                        state.limit(window, cx);
                    }
                    cx.emit(match event {
                        input::InputEvent::Change => TextEvent::Change,
                        // Enter alone starts a new line in a text with several lines.
                        input::InputEvent::PressEnter { secondary, .. } if *secondary || $enter => {
                            TextEvent::Submit
                        }
                        input::InputEvent::PressEnter { .. } => return,
                        input::InputEvent::Focus => TextEvent::Focus,
                        input::InputEvent::Blur => TextEvent::Blur,
                    });
                    cx.notify();
                });
                Self {
                    input,
                    max_length: None,
                    _events: events,
                }
            }

            pub fn default_value(
                mut self,
                value: impl Into<SharedString>,
                window: &mut Window,
                cx: &mut Context<Self>,
            ) -> Self {
                self.set_value(value, window, cx);
                self
            }

            /// The longest text in characters.
            pub fn max_length(mut self, max_length: usize, cx: &mut Context<Self>) -> Self {
                self.max_length = Some(max_length);
                cx.notify();
                self
            }

            /// Removes the characters before the caret that do not fit.
            fn limit(&mut self, window: &mut Window, cx: &mut Context<Self>) {
                let Some(max) = self.max_length else { return };
                self.input.update(cx, |input, cx| {
                    let text = input.value();
                    let extra = text.chars().count().saturating_sub(max);
                    if extra == 0 {
                        return;
                    }
                    let caret = input.cursor();
                    let start = text[..caret]
                        .char_indices()
                        .rev()
                        .nth(extra - 1)
                        .map_or(0, |(index, _)| index);
                    input.set_value(format!("{}{}", &text[..start], &text[caret..]), window, cx);
                    input.set_selected_range(start..start, cx);
                });
            }

            pub fn value(&self, cx: &App) -> SharedString {
                self.input.read(cx).value()
            }

            pub fn set_value(
                &mut self,
                value: impl Into<SharedString>,
                window: &mut Window,
                cx: &mut Context<Self>,
            ) {
                let value: SharedString = value.into();
                self.input
                    .update(cx, |input, cx| input.set_value(value, window, cx));
                cx.notify();
            }

            /// Writes text at the caret, or in place of the selection, and moves the focus here.
            pub fn insert(
                &self,
                text: impl Into<SharedString>,
                window: &mut Window,
                cx: &mut App,
            ) {
                let text: SharedString = text.into();
                self.input.update(cx, |input, cx| {
                    input.focus(window, cx);
                    input.replace(text, window, cx);
                });
            }

            pub fn select_all(&self, window: &mut Window, cx: &mut App) {
                self.input
                    .update(cx, |input, cx| input.select_all(window, cx));
            }

            pub fn focus(&self, window: &mut Window, cx: &mut App) {
                self.input.update(cx, |input, cx| input.focus(window, cx));
            }
        }

        impl Focusable for $name {
            fn focus_handle(&self, cx: &App) -> FocusHandle {
                self.input.focus_handle(cx)
            }
        }
    };
}

text_state! {
    /// The text of a [`crate::TextField`], a [`crate::PasswordInput`], or a [`crate::SearchField`]. Subscribe to it
    /// for [`TextEvent`].
    TextFieldState input::InputState, submits_on_enter: true
}

text_state! {
    /// The text of a [`crate::Textarea`]. Subscribe to it for [`TextEvent`].
    TextareaState input::TextareaState, submits_on_enter: false
}
