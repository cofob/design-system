use std::rc::Rc;

use gpui::{
    App, AppContext as _, Context, CursorStyle, Entity, EventEmitter, FocusHandle, Focusable,
    InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, RenderOnce, Role,
    SharedString, Styled as _, Subscription, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::input::{
    Backspace, Enter, InputAccessibility, InputBase, InputEvent, InputState, Paste,
};

use crate::{
    components::{
        chips::{Chip, chips, row_gap},
        copy::announcement,
        field::{FieldProps, control_box, field_props},
        text_field::editor_style,
    },
    focus_ring::focus_ring,
    theme::{Theme, length},
};

/// The values of a [`TagsInput`] changed.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct TagsInputChange;

/// The texts of a [`TagsInput`].
#[derive(Clone, Copy)]
pub struct TagsInputLabels {
    pub remove: fn(&str) -> String,
    pub added: fn(&str) -> String,
    pub removed: fn(&str) -> String,
    pub duplicate: fn(&str) -> String,
    pub max: fn(usize) -> String,
}

impl Default for TagsInputLabels {
    fn default() -> Self {
        Self {
            remove: |value| format!("Remove {value}"),
            added: |value| format!("Added {value}"),
            removed: |value| format!("Removed {value}"),
            duplicate: |value| format!("{value} is already added"),
            max: |max| format!("Add no more than {max}."),
        }
    }
}

type Validate = Rc<dyn Fn(&str) -> Option<SharedString>>;

/// The values of a [`TagsInput`]. Subscribe to it for [`TagsInputChange`].
pub struct TagsInputState {
    input: Entity<InputState>,
    values: Vec<SharedString>,
    max: Option<usize>,
    validate: Option<Validate>,
    labels: TagsInputLabels,
    problem: Option<SharedString>,
    announcement: SharedString,
    _events: Subscription,
}

impl EventEmitter<TagsInputChange> for TagsInputState {}

impl TagsInputState {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| InputState::new(window, cx));
        let events = cx.subscribe_in(&input, window, |state, input, event, window, cx| {
            match event {
                InputEvent::Change => {
                    let text = input.read(cx).value();
                    match text.rsplit_once(',') {
                        Some((before, after)) => state.add(before, after.trim_start(), window, cx),
                        None => state.problem = None,
                    }
                }
                // Another window has the focus now, and the person can come back to the text.
                InputEvent::Blur if window.is_window_active() => state.commit(window, cx),
                _ => {}
            }
            cx.notify();
        });
        Self {
            input,
            values: Vec::new(),
            max: None,
            validate: None,
            labels: TagsInputLabels::default(),
            problem: None,
            announcement: SharedString::default(),
            _events: events,
        }
    }

    pub fn default_value<T: Into<SharedString>>(
        mut self,
        values: impl IntoIterator<Item = T>,
    ) -> Self {
        self.values = values.into_iter().map(Into::into).collect();
        self
    }

    /// The largest number of values.
    pub fn max(mut self, max: usize) -> Self {
        self.max = Some(max);
        self
    }

    /// Returns an error text for a value that is not valid.
    pub fn validate(mut self, validate: impl Fn(&str) -> Option<SharedString> + 'static) -> Self {
        self.validate = Some(Rc::new(validate));
        self
    }

    pub fn labels(mut self, labels: TagsInputLabels) -> Self {
        self.labels = labels;
        self
    }

    pub fn value(&self) -> &[SharedString] {
        &self.values
    }

    pub fn set_value(&mut self, values: Vec<SharedString>, cx: &mut Context<Self>) {
        self.values = values;
        cx.notify();
    }

    fn text(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    /// Adds the text that waits in the input.
    fn commit(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let text = self.text(cx);
        if !text.trim().is_empty() {
            self.add(&text, "", window, cx);
        }
    }

    /// Adds the values of a text with commas. `rest` stays in the input, together with the values that are not valid.
    fn add(&mut self, text: &str, rest: &str, window: &mut Window, cx: &mut Context<Self>) {
        let (mut added, mut duplicates, mut rejected) = (Vec::new(), Vec::new(), Vec::new());
        self.problem = None;
        for value in text.split(',').map(str::trim).filter(|v| !v.is_empty()) {
            if self.values.iter().any(|known| known == value) {
                duplicates.push(value);
                continue;
            }
            let problem = match self.max.filter(|max| self.values.len() >= *max) {
                Some(max) => Some((self.labels.max)(max).into()),
                None => self.validate.as_ref().and_then(|validate| validate(value)),
            };
            if problem.is_some() {
                self.problem = self.problem.take().or(problem);
                rejected.push(value);
            } else {
                self.values.push(SharedString::new(value));
                added.push(value);
            }
        }
        let mut messages = Vec::new();
        if !added.is_empty() {
            messages.push((self.labels.added)(&added.join(", ")));
            cx.emit(TagsInputChange);
        }
        if !duplicates.is_empty() {
            messages.push((self.labels.duplicate)(&duplicates.join(", ")));
        }
        self.announcement = messages.join(". ").into();
        if !rest.is_empty() {
            rejected.push(rest);
        }
        let rest = rejected.join(", ");
        self.input
            .update(cx, |input, cx| input.set_value(rest, window, cx));
        cx.notify();
    }

    fn remove(&mut self, index: usize, cx: &mut Context<Self>) {
        let value = self.values.remove(index);
        self.announcement = (self.labels.removed)(&value).into();
        self.problem = None;
        cx.emit(TagsInputChange);
        cx.notify();
    }
}

impl Focusable for TagsInputState {
    fn focus_handle(&self, cx: &App) -> FocusHandle {
        self.input.focus_handle(cx)
    }
}

/// Input for several short texts. Enter and a comma add the text, Backspace removes the last one.
#[derive(IntoElement)]
pub struct TagsInput {
    state: Entity<TagsInputState>,
    props: FieldProps,
    placeholder: SharedString,
}

field_props!(TagsInput);

impl TagsInput {
    pub fn new(state: &Entity<TagsInputState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            placeholder: SharedString::default(),
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = placeholder.into();
        self
    }
}

impl RenderOnce for TagsInput {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let id = self.state.entity_id();
        let disabled = self.props.is_disabled();
        let state = self.state.read(cx);
        self.props.error = state.problem.clone().or(self.props.error);
        let input = state.input.clone();
        let message = state.announcement.clone();
        let items = state
            .values
            .iter()
            .map(|value| Chip {
                label: value.clone(),
                remove_label: (state.labels.remove)(value).into(),
            })
            .collect();

        let name = self.props.text_input_name();
        let placeholder = self.placeholder;
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::TextInput))
                    .with_label(Some(name))
                    .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        let ring = focus.is_focused(window);
        let chips = chips(
            id,
            items,
            &focus,
            disabled,
            {
                let state = self.state.clone();
                move |index, _, cx| state.update(cx, |state, cx| state.remove(index, cx))
            },
            window,
            cx,
        );

        let frame = InputBase::new(("tags-input", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let invalid = self.props.is_invalid();
        let control = control_box(frame, self.props.size, invalid, disabled, &theme)
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .on_action({
                let state = self.state.clone();
                move |_: &Enter, window, cx| {
                    state.update(cx, |state, cx| {
                        if state.text(cx).trim().is_empty() {
                            cx.propagate();
                        } else {
                            state.commit(window, cx);
                        }
                    });
                }
            })
            .on_action({
                let state = self.state.clone();
                move |_: &Backspace, _, cx| {
                    state.update(cx, |state, cx| match state.values.len().checked_sub(1) {
                        Some(last) if state.text(cx).is_empty() => state.remove(last, cx),
                        _ => cx.propagate(),
                    });
                }
            })
            // A single-line input removes line breaks, but here they separate values.
            .capture_action({
                let input = input.clone();
                move |_: &Paste, window, cx| {
                    let text = cx.read_from_clipboard().and_then(|item| item.text());
                    if let Some(text) = text.filter(|text| text.trim().contains(['\n', '\t'])) {
                        let text = text.trim().replace(['\n', '\t', '\r'], ",") + ",";
                        input.update(cx, |input, cx| input.insert(text, window, cx));
                        cx.stop_propagation();
                    }
                }
            })
            .opacity(1.)
            .flex_wrap()
            .gap_x(length(metrics.space_1))
            .gap_y(row_gap(&theme))
            .px(length(metrics.space_1))
            .py(length(metrics.control_padding_block_sm))
            .when(!disabled, |this| this.cursor(CursorStyle::IBeam))
            .children(chips)
            .child(
                div()
                    .flex_1()
                    .flex_basis(length(64.))
                    .min_w(length(64.))
                    .px(length(metrics.space_2))
                    .py(length(metrics.control_padding_block_md / 2.))
                    .child(input),
            );
        self.props
            .field(Some(&focus))
            .tall(&theme)
            .child(focus_ring(control, ring, length(metrics.radius_md), &theme))
            .child(announcement(("tags-input", id).into(), message))
    }
}
