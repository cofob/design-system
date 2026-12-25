use std::{
    ops::Range,
    path::PathBuf,
    pin::Pin,
    rc::Rc,
    task::{Poll, Waker},
};

use gpui::{
    AnyElement, App, Bounds, ClipboardEntry, Context, CursorStyle, ElementId, Entity,
    ExternalPaths, Focusable as _, InteractiveElement as _, IntoElement, KeyDownEvent, MouseButton,
    ParentElement as _, Pixels, RenderOnce, Role, ScrollHandle, SharedString, Styled as _, Task,
    Window, div, prelude::FluentBuilder as _, px,
};
use gpui_kit::base::{
    ElementExt as _,
    input::{
        Enter, Escape, IndentInline, InputAccessibility, InputBase, MoveDown, MoveUp, Paste,
        TextareaState as Input,
    },
};

use crate::{
    ButtonVariant, Choice, Icon, IconButton, Side,
    components::{
        copy::announcement,
        field::{FieldMessage, control_box},
        floating::{Place, floating},
        option_list::{OptionList, option_list, step},
        text_field::editor_style,
        text_marks::formatting_key,
        text_state::TextareaState,
    },
    focus_ring::focus_ring,
    icons,
    theme::{ROOT_FONT_SIZE, Size, Theme, color, length},
};

/// The largest height of the text in pixels.
const MAX_HEIGHT: f32 = 192.;
/// The width of the suggestions in pixels.
const SUGGESTIONS_WIDTH: f32 = 256.;

/// An item of [`MessageSuggestions`].
#[derive(Clone)]
pub struct MessageSuggestion {
    choice: Choice,
    text: Option<SharedString>,
}

impl MessageSuggestion {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            choice: Choice::new(id, label),
            text: None,
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.choice = self.choice.description(description);
        self
    }

    /// A sign before the label, such as an emoji.
    pub fn leading(mut self, leading: impl Into<SharedString>) -> Self {
        self.choice.sign = Some(leading.into());
        self
    }

    /// The text for the message. Without it, the sign and the label.
    pub fn text(mut self, text: impl Into<SharedString>) -> Self {
        self.text = Some(text.into());
        self
    }
}

type Search = Rc<dyn Fn(&str, &mut App) -> Task<Vec<MessageSuggestion>>>;

/// A list that opens while the person types a word that starts with a sign, such as `@` for people.
#[derive(Clone)]
pub struct MessageSuggestions {
    sign: SharedString,
    label: SharedString,
    search: Search,
}

impl MessageSuggestions {
    /// The search gets the text after the sign, which is empty at first.
    pub fn new(
        sign: impl Into<SharedString>,
        label: impl Into<SharedString>,
        search: impl Fn(&str) -> Vec<MessageSuggestion> + 'static,
    ) -> Self {
        Self::load(sign, label, move |query, _| Task::ready(search(query)))
    }

    /// For a search that needs time. A new search stops the old one.
    pub fn load(
        sign: impl Into<SharedString>,
        label: impl Into<SharedString>,
        search: impl Fn(&str, &mut App) -> Task<Vec<MessageSuggestion>> + 'static,
    ) -> Self {
        Self {
            sign: sign.into(),
            label: label.into(),
            search: Rc::new(search),
        }
    }
}

/// The word before the caret, if it starts with one of the signs: the sign, the text after it, and the place.
fn find_word<'a>(
    text: &'a str,
    suggestions: &'a [MessageSuggestions],
) -> Option<(&'a MessageSuggestions, &'a str, Range<usize>)> {
    let start = text
        .char_indices()
        .rev()
        .find(|(_, char)| char.is_whitespace())
        .map_or(0, |(index, char)| index + char.len_utf8());
    let word = &text[start..];
    suggestions.iter().find_map(|suggestions| {
        let query = word.strip_prefix(suggestions.sign.as_ref())?;
        (!suggestions.sign.is_empty()).then_some((suggestions, query, start..text.len()))
    })
}

/// The result of a task that needs no time.
fn ready<T: Unpin + 'static>(mut task: Task<T>) -> Result<T, Task<T>> {
    let mut context = std::task::Context::from_waker(Waker::noop());
    match Pin::new(&mut task).poll(&mut context) {
        Poll::Ready(result) => Ok(result),
        Poll::Pending => Err(task),
    }
}

/// The open list of suggestions.
#[derive(Default)]
struct Found {
    /// The word whose list is open, was closed, or has no items.
    word: Option<(usize, String)>,
    range: Range<usize>,
    sign: SharedString,
    label: SharedString,
    items: Rc<[MessageSuggestion]>,
    active: usize,
    /// The field has the focus, so a screen reader does not read the option that an arrow key chose.
    announcement: SharedString,
    scroll: ScrollHandle,
    bounds: Bounds<Pixels>,
    search: Option<Task<()>>,
}

impl Found {
    /// Looks at the word before the caret.
    fn update(
        &mut self,
        input: &Entity<Input>,
        suggestions: &[MessageSuggestions],
        focused: bool,
        cx: &mut Context<Self>,
    ) {
        let (text, selection) = {
            let input = input.read(cx);
            (input.value(), input.selected_range())
        };
        let found = (focused && selection.is_empty())
            .then(|| find_word(&text[..selection.start], suggestions))
            .flatten();
        let word = found.as_ref().map(|(suggestions, query, range)| {
            (range.start, format!("{}{query}", suggestions.sign))
        });
        if word == self.word {
            return;
        }
        self.word = word;
        self.search = None;
        let Some((suggestions, query, range)) = found else {
            self.items = Rc::default();
            return;
        };
        self.range = range;
        self.sign = suggestions.sign.clone();
        self.label = suggestions.label.clone();
        let search = (suggestions.search)(query, cx);
        let search = match ready(search) {
            Ok(items) => return self.show(items),
            Err(search) => search,
        };
        self.search = Some(cx.spawn(async move |found, cx| {
            let items = search.await;
            found
                .update(cx, |found, cx| {
                    found.show(items);
                    cx.notify();
                })
                .ok();
        }));
    }

    fn show(&mut self, items: Vec<MessageSuggestion>) {
        self.items = items.into();
        self.active = 0;
        self.announcement = SharedString::default();
        self.scroll = ScrollHandle::new();
    }

    fn highlight(&mut self, index: usize, cx: &mut Context<Self>) {
        self.active = index;
        self.announcement = self.items[index].choice.label.clone();
        self.scroll.scroll_to_item(index);
        cx.notify();
    }

    fn close(&mut self, cx: &mut Context<Self>) {
        self.items = Rc::default();
        self.search = None;
        cx.notify();
    }

    fn choose(
        found: &Entity<Self>,
        index: usize,
        input: &Entity<Input>,
        window: &mut Window,
        cx: &mut App,
    ) {
        let Some((range, text)) = found.update(cx, |found, cx| {
            let item = found.items.get(index)?;
            let text = item
                .text
                .clone()
                .unwrap_or_else(|| format!("{}{}", found.sign, item.choice.label).into());
            let range = found.range.clone();
            found.close(cx);
            Some((range, text))
        }) else {
            return;
        };
        input.update(cx, |input, cx| {
            input.set_selected_range(range, cx);
            input.replace(format!("{text} "), window, cx);
        });
    }
}

/// A file that a person pastes or drops on a [`MessageComposer`].
#[derive(Clone, Debug, PartialEq)]
pub enum MessageFile {
    Path(PathBuf),
    /// A picture from the clipboard.
    Image(gpui::Image),
}

type SendHandler = Rc<dyn Fn(SharedString, &mut Window, &mut App) -> Task<bool>>;
type KeyHandler = Rc<dyn Fn(&mut Window, &mut App)>;
type FilesHandler = Rc<dyn Fn(Vec<MessageFile>, &mut Window, &mut App)>;

/// Text field and button that send a message. The state has the text.
#[derive(IntoElement)]
pub struct MessageComposer {
    state: Entity<TextareaState>,
    label: SharedString,
    placeholder: Option<SharedString>,
    send_label: SharedString,
    allow_empty: bool,
    pending: bool,
    disabled: bool,
    error: Option<SharedString>,
    header: Option<AnyElement>,
    actions: Vec<AnyElement>,
    formatting: bool,
    suggestions: Vec<MessageSuggestions>,
    results_label: Rc<dyn Fn(usize) -> SharedString>,
    on_send: Option<SendHandler>,
    on_files: Option<FilesHandler>,
    on_arrow_up: Option<KeyHandler>,
    on_escape: Option<KeyHandler>,
}

impl MessageComposer {
    pub fn new(state: &Entity<TextareaState>) -> Self {
        Self {
            state: state.clone(),
            label: "Message".into(),
            placeholder: None,
            send_label: "Send".into(),
            allow_empty: false,
            pending: false,
            disabled: false,
            error: None,
            header: None,
            actions: Vec::new(),
            formatting: false,
            suggestions: Vec::new(),
            results_label: Rc::new(|count| match count {
                1 => "1 suggestion".into(),
                _ => format!("{count} suggestions").into(),
            }),
            on_send: None,
            on_files: None,
            on_arrow_up: None,
            on_escape: None,
        }
    }

    /// Accessible name of the field.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// The default is the label.
    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    /// Accessible name of the button.
    pub fn send_label(mut self, label: impl Into<SharedString>) -> Self {
        self.send_label = label.into();
        self
    }

    /// Sends without a text, for example a message that has only files.
    pub fn allow_empty(mut self, allow_empty: bool) -> Self {
        self.allow_empty = allow_empty;
        self
    }

    /// Shows a spinner in the button and blocks the field.
    pub fn pending(mut self, pending: bool) -> Self {
        self.pending = pending;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Text below the field. An empty text shows nothing.
    pub fn error(mut self, error: impl Into<SharedString>) -> Self {
        let error: SharedString = error.into();
        self.error = (!error.is_empty()).then_some(error);
        self
    }

    /// Content above the text, such as a [`crate::MessageQuote`] or an [`crate::AttachmentList`].
    pub fn header(mut self, header: impl IntoElement) -> Self {
        self.header = Some(header.into_any_element());
        self
    }

    /// A button before the send button.
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.actions.push(action.into_any_element());
        self
    }

    /// Shortcuts for bold, italic, strikethrough, and code add Markdown marks to the text.
    pub fn formatting(mut self, formatting: bool) -> Self {
        self.formatting = formatting;
        self
    }

    pub fn suggestions(mut self, suggestions: MessageSuggestions) -> Self {
        self.suggestions.push(suggestions);
        self
    }

    /// Announces the number of suggestions.
    pub fn results_label(mut self, label: impl Fn(usize) -> SharedString + 'static) -> Self {
        self.results_label = Rc::new(label);
        self
    }

    /// Gets the text without spaces at its ends, and then empties the field.
    pub fn on_send(self, handler: impl Fn(SharedString, &mut Window, &mut App) + 'static) -> Self {
        self.on_send_async(move |text, window, cx| {
            handler(text, window, cx);
            Task::ready(true)
        })
    }

    /// The composer is pending until the task ends. The field keeps the text if the result is false.
    pub fn on_send_async(
        mut self,
        handler: impl Fn(SharedString, &mut Window, &mut App) -> Task<bool> + 'static,
    ) -> Self {
        self.on_send = Some(Rc::new(handler));
        self
    }

    /// Receives files that the person pastes, or drops on the composer.
    pub fn on_files(
        mut self,
        handler: impl Fn(Vec<MessageFile>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_files = Some(Rc::new(handler));
        self
    }

    /// Runs for the up arrow key while the field is empty, for example to change the last message.
    pub fn on_arrow_up(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_arrow_up = Some(Rc::new(handler));
        self
    }

    /// Runs for Escape while no suggestions are open, for example to remove a quote.
    pub fn on_escape(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_escape = Some(Rc::new(handler));
        self
    }
}

fn send(
    state: &Entity<TextareaState>,
    sending: &Entity<bool>,
    on_send: Option<&SendHandler>,
    window: &mut Window,
    cx: &mut App,
) {
    let Some(on_send) = on_send else { return };
    let text = state.read(cx).value(cx).trim().to_string().into();
    let task = on_send(text, window, cx);
    let task = match ready(task) {
        Ok(sent) => {
            if sent {
                state.update(cx, |state, cx| state.set_value("", window, cx));
            }
            return;
        }
        Err(task) => task,
    };
    let set = |value: bool, sending: &Entity<bool>, cx: &mut App| {
        sending.update(cx, |sending, cx| {
            *sending = value;
            cx.notify();
        });
    };
    set(true, sending, cx);
    let (state, sending) = (state.clone(), sending.clone());
    window
        .spawn(cx, async move |cx| {
            let sent = task.await;
            cx.update(|window, cx| {
                set(false, &sending, cx);
                if sent {
                    state.update(cx, |state, cx| state.set_value("", window, cx));
                }
            })
            .ok();
        })
        .detach();
}

/// The files in the clipboard, if it has no text.
fn pasted_files(cx: &App) -> Vec<MessageFile> {
    let Some(clipboard) = cx.read_from_clipboard() else {
        return Vec::new();
    };
    let has_paths = |entry: &ClipboardEntry| matches!(entry, ClipboardEntry::ExternalPaths(_));
    // A copied file can also have its path as text.
    if clipboard.text().is_some_and(|text| !text.is_empty())
        && !clipboard.entries().iter().any(has_paths)
    {
        return Vec::new();
    }
    clipboard
        .into_entries()
        .flat_map(|entry| match entry {
            ClipboardEntry::ExternalPaths(paths) => paths
                .paths()
                .iter()
                .cloned()
                .map(MessageFile::Path)
                .collect(),
            ClipboardEntry::Image(image) => vec![MessageFile::Image(image)],
            ClipboardEntry::String(_) => Vec::new(),
        })
        .collect()
}

impl RenderOnce for MessageComposer {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let id = self.state.entity_id();
        let sending = window.use_keyed_state(("composer-sending", id), cx, |_, _| false);
        let found =
            window.use_keyed_state(("composer-suggestions", id), cx, |_, _| Found::default());
        let input = self.state.read(cx).input.clone();
        let busy = self.pending || *sending.read(cx);
        let disabled = self.disabled;
        let can_send =
            !busy && !disabled && (self.allow_empty || !input.read(cx).value().trim().is_empty());

        // The height of the lines.
        let line = 24. * metrics.density_scale;
        let padding = (metrics.control_height_md - line) / 2.;
        let max_rows =
            ((MAX_HEIGHT * metrics.density_scale - 2. * padding) / line).floor() as usize;
        let applied = window.use_keyed_state(("composer-rows", id), cx, |_, _| 0);
        let placeholder = self.placeholder.unwrap_or_else(|| self.label.clone());
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            input.set_readonly(busy, cx);
            if *applied.read(cx) != max_rows {
                input.set_auto_grow(1, max_rows, cx);
                applied.update(cx, |applied, _| *applied = max_rows);
            }
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::MultilineTextInput))
                    .with_label(Some(self.label))
                    .with_placeholder(Some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        let focused = focus.is_focused(window);
        if !self.suggestions.is_empty() {
            found.update(cx, |found, cx| {
                found.update(&input, &self.suggestions, focused && !disabled && !busy, cx);
            });
        }
        let (items, active, bounds) = {
            let found = found.read(cx);
            (found.items.clone(), found.active, found.bounds)
        };
        let choices: Rc<[Choice]> = items.iter().map(|item| item.choice.clone()).collect();
        let open = !choices.is_empty();

        let frame = InputBase::new(("composer", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let control = control_box(frame, Size::Md, self.error.is_some(), false, &theme)
            .rounded(length(metrics.radius_xl))
            .p(length(metrics.space_1))
            .flex_col()
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .cursor(if disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::IBeam
            })
            .when(disabled, |this| this.bg(color(palette.surface_muted)));

        let send = {
            let (state, on_send) = (self.state.clone(), self.on_send);
            move |window: &mut Window, cx: &mut App| {
                send(&state, &sending, on_send.as_ref(), window, cx);
            }
        };
        let send_button = IconButton::new(("composer-send", id), self.send_label)
            .icon(Icon::new(icons::ARROW_UP))
            .variant(ButtonVariant::Primary)
            .loading(busy)
            .disabled(!can_send)
            .on_click({
                let (send, focus) = (send.clone(), focus.clone());
                move |_, window, cx| {
                    focus.focus(window, cx);
                    send(window, cx);
                }
            });

        let choose = {
            let (found, input) = (found.clone(), input.clone());
            move |index: usize, window: &mut Window, cx: &mut App| {
                Found::choose(&found, index, &input, window, cx);
            }
        };
        let arrow = |forward: bool| {
            let (found, choices) = (found.clone(), choices.clone());
            move |cx: &mut App| {
                if let Some(next) = step(&choices, Some(active), forward) {
                    cx.stop_propagation();
                    found.update(cx, |found, cx| found.highlight(next, cx));
                }
            }
        };
        let (up, down) = (arrow(false), arrow(true));
        let (on_arrow_up, on_escape) = (self.on_arrow_up, self.on_escape);
        let empty = input.read(cx).value().is_empty();
        let text = div()
            .flex_1()
            .min_w_0()
            .px(length(metrics.space_3))
            .py(length(padding))
            .line_height(length(line))
            .capture_action(move |_: &MoveUp, window, cx| {
                if let Some(on_arrow_up) = on_arrow_up.as_ref().filter(|_| empty && !open) {
                    cx.stop_propagation();
                    on_arrow_up(window, cx);
                } else {
                    up(cx);
                }
            })
            .capture_action(move |_: &MoveDown, _, cx| down(cx))
            .capture_action({
                let choose = choose.clone();
                move |action: &Enter, window, cx| {
                    if open && !action.shift && !action.secondary {
                        cx.stop_propagation();
                        choose(active, window, cx);
                    } else if !action.shift {
                        cx.stop_propagation();
                        if can_send {
                            send(window, cx);
                        }
                    }
                }
            })
            .capture_action({
                let choose = choose.clone();
                move |_: &IndentInline, window, cx| {
                    if open {
                        cx.stop_propagation();
                        choose(active, window, cx);
                    }
                }
            })
            .capture_action({
                let found = found.clone();
                move |_: &Escape, window, cx| {
                    if open {
                        cx.stop_propagation();
                        found.update(cx, |found, cx| found.close(cx));
                    } else if let Some(on_escape) = &on_escape {
                        cx.stop_propagation();
                        on_escape(window, cx);
                    }
                }
            })
            .when_some(
                self.on_files.clone().filter(|_| !disabled),
                |this, on_files| {
                    this.capture_action(move |_: &Paste, window, cx| {
                        let files = pasted_files(cx);
                        if !files.is_empty() {
                            cx.stop_propagation();
                            on_files(files, window, cx);
                        }
                    })
                },
            )
            .when(self.formatting, |this| {
                let input = input.clone();
                this.on_key_down(move |event: &KeyDownEvent, window, cx| {
                    if formatting_key(&input, &event.keystroke, window, cx) {
                        cx.stop_propagation();
                    }
                })
            })
            .child(input);
        let control = control
            .children(self.header.map(|header| {
                div()
                    .w_full()
                    .min_w_0()
                    .mb(length(metrics.space_1))
                    .cursor(CursorStyle::Arrow)
                    .child(header)
            }))
            .child(
                div().flex().w_full().items_end().child(text).child(
                    div()
                        .flex()
                        .flex_none()
                        .items_center()
                        .gap(length(metrics.space_1))
                        .cursor(CursorStyle::Arrow)
                        .children(self.actions)
                        .child(send_button),
                ),
            );
        let control = focus_ring(control, focused, length(metrics.radius_xl), &theme);

        let list = open.then(|| {
            let (label, scroll) = {
                let found = found.read(cx);
                (found.label.clone(), found.scroll.clone())
            };
            option_list(
                OptionList {
                    id: ("composer-list", id).into(),
                    label,
                    options: &choices,
                    active: Some(active),
                    selected: &[],
                    multiple: false,
                    message: SharedString::default(),
                    scroll,
                    width: px(SUGGESTIONS_WIDTH / ROOT_FONT_SIZE * f32::from(window.rem_size())),
                    on_highlight: {
                        let found = found.clone();
                        Rc::new(move |index, _, cx| {
                            found.update(cx, |found, cx| {
                                found.active = index;
                                cx.notify();
                            });
                        })
                    },
                    on_choose: Rc::new(choose),
                },
                window,
                cx,
            )
        });
        let active_label = found.read(cx).announcement.clone();
        let status = if !open {
            SharedString::default()
        } else if active_label.is_empty() {
            (self.results_label)(choices.len())
        } else {
            active_label
        };
        let gap = length(metrics.space_1).to_pixels(window.rem_size());
        div()
            .id(("message-composer", id))
            .relative()
            .flex()
            .flex_col()
            .w_full()
            .max_w(length(704.))
            .min_w_0()
            .gap(length(metrics.space_1_5))
            .child(
                div()
                    .id("drop")
                    .w_full()
                    .min_w_0()
                    .rounded(length(metrics.radius_xl))
                    .on_prepaint(move |bounds, _, cx| {
                        found.update(cx, |found, _| found.bounds = bounds);
                    })
                    .when_some(self.on_files.filter(|_| !disabled), |this, on_files| {
                        this.drag_over::<ExternalPaths>(move |style, _, _, _| {
                            style.bg(color(palette.accent_soft))
                        })
                        .on_drop(
                            move |paths: &ExternalPaths, window, cx| {
                                let files = paths.paths().iter().cloned();
                                on_files(files.map(MessageFile::Path).collect(), window, cx);
                            },
                        )
                    })
                    .child(control),
            )
            .children(FieldMessage::new(
                &("composer", id).into(),
                self.error,
                None,
                &theme,
            ))
            .children(list.map(|list| floating(Place::Side(bounds, Side::Top, gap), list)))
            .child(announcement(ElementId::from(("composer", id)), status))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_word_starts_with_a_sign() {
        let suggestions = [
            MessageSuggestions::new("@", "People", |_| Vec::new()),
            MessageSuggestions::new("", "Nothing", |_| Vec::new()),
        ];
        let find = |text: &str| {
            find_word(text, &suggestions).map(|(_, query, range)| (query.to_string(), range))
        };
        assert_eq!(find("Hello @ad"), Some(("ad".into(), 6..9)));
        assert_eq!(find("Да @"), Some((String::new(), 5..6)));
        assert_eq!(find("mail@example"), None);
        assert_eq!(find("@ada "), None);
        assert_eq!(find(""), None);
    }
}
