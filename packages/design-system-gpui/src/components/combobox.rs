use std::{rc::Rc, time::Duration};

use gpui::{
    App, AppContext as _, Bounds, Context, CursorStyle, Entity, EventEmitter, FocusHandle,
    Focusable, InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, Pixels,
    RenderOnce, Role, ScrollHandle, SharedString, Styled as _, Subscription, Task, Window, div,
    prelude::FluentBuilder as _,
};
use gpui_kit::base::{
    self, ElementExt as _, Popup,
    actions::{SelectDown, SelectUp},
    input::{
        Backspace, Enter, InputAccessibility, InputBase, InputEvent, InputState, MoveEnd, MoveHome,
    },
};

use crate::{
    components::{
        chips::{Chip, chips, row_gap},
        choice::Choice,
        copy::announcement,
        field::{FieldProps, control_box, control_padding, field_props},
        input_action::{InputAction, input_action},
        option_list::{OptionList, grouped, option_list, reveal, step},
        text_field::editor_style,
        value::toggled,
    },
    focus_ring::focus_ring,
    icon::Icon,
    icons,
    theme::{Size, Theme, color, length},
};

/// What changed in a [`Combobox`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ComboboxEvent {
    /// The person selected or removed an option.
    Value,
    /// The person changed the text.
    Text,
}

/// The texts of a [`Combobox`].
#[derive(Clone, Copy)]
pub struct ComboboxLabels {
    pub clear: &'static str,
    pub no_results: &'static str,
    pub loading: &'static str,
    pub load_error: &'static str,
    pub results: fn(usize) -> String,
    pub remove: fn(&str) -> String,
    pub added: fn(&str) -> String,
    pub removed: fn(&str) -> String,
}

impl Default for ComboboxLabels {
    fn default() -> Self {
        Self {
            clear: "Clear",
            no_results: "No results found",
            loading: "Loading options",
            load_error: "Could not load the options",
            results: |count| match count {
                1 => "1 result".into(),
                count => format!("{count} results"),
            },
            remove: |label| format!("Remove {label}"),
            added: |label| format!("Added {label}"),
            removed: |label| format!("Removed {label}"),
        }
    }
}

type Load = Rc<dyn Fn(SharedString, &mut App) -> Task<Option<Vec<Choice>>>>;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Loading {
    Idle,
    Pending,
    Loaded,
    Failed,
}

/// The options, the value, and the text of a [`Combobox`]. Subscribe to it for [`ComboboxEvent`].
pub struct ComboboxState {
    input: Entity<InputState>,
    options: Vec<Choice>,
    loaded: Vec<Choice>,
    loading: Loading,
    load: Option<Load>,
    search: Option<Task<()>>,
    /// Selected options that the current options do not contain.
    chosen: Vec<Choice>,
    values: Vec<SharedString>,
    multiple: bool,
    max_length: Option<usize>,
    labels: ComboboxLabels,
    open: bool,
    active: Option<usize>,
    announcement: SharedString,
    scroll: ScrollHandle,
    bounds: Bounds<Pixels>,
    _events: Subscription,
}

impl EventEmitter<ComboboxEvent> for ComboboxState {}

impl ComboboxState {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| InputState::new(window, cx));
        let events = cx.subscribe_in(&input, window, |state, _, event, window, cx| {
            match event {
                InputEvent::Change => state.text_changed(window, cx),
                InputEvent::Blur if window.is_window_active() => state.leave(window, cx),
                _ => {}
            }
            cx.notify();
        });
        Self {
            input,
            options: Vec::new(),
            loaded: Vec::new(),
            loading: Loading::Idle,
            load: None,
            search: None,
            chosen: Vec::new(),
            values: Vec::new(),
            multiple: false,
            max_length: None,
            labels: ComboboxLabels::default(),
            open: false,
            active: None,
            announcement: SharedString::default(),
            scroll: ScrollHandle::new(),
            bounds: Bounds::default(),
            _events: events,
        }
    }

    /// With [`ComboboxState::load_options`], these are the options for an empty text.
    pub fn options<T: Into<Choice>>(mut self, options: impl IntoIterator<Item = T>) -> Self {
        self.options = options.into_iter().map(Into::into).collect();
        self
    }

    /// Searches the options for a text, for example on a server.
    pub fn load_options<E: 'static>(
        mut self,
        load: impl Fn(SharedString, &mut App) -> Task<Result<Vec<Choice>, E>> + 'static,
    ) -> Self {
        self.load = Some(Rc::new(move |text, cx| {
            let options = load(text, cx);
            cx.spawn(async move |_| options.await.ok())
        }));
        self
    }

    /// Selects several options. They are chips before the text.
    pub fn multiple(mut self) -> Self {
        self.multiple = true;
        self
    }

    /// The first value. Set the options before it.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        values: impl IntoIterator<Item = T>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        self.set_value(values, window, cx);
        self
    }

    /// The first text, if it is not the label of the value.
    pub fn default_text(
        self,
        text: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        self.write(text.into(), window, cx);
        self
    }

    /// The longest text in characters.
    pub fn max_length(mut self, max_length: usize) -> Self {
        self.max_length = Some(max_length);
        self
    }

    pub fn labels(mut self, labels: ComboboxLabels) -> Self {
        self.labels = labels;
        self
    }

    /// The values of the selected options. Without [`ComboboxState::multiple`] there is one or none.
    pub fn value(&self) -> &[SharedString] {
        &self.values
    }

    pub fn set_value<T: Into<SharedString>>(
        &mut self,
        values: impl IntoIterator<Item = T>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.values = values.into_iter().map(Into::into).collect();
        self.show_value(window, cx);
        cx.notify();
    }

    pub fn set_options(
        &mut self,
        options: Vec<Choice>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.options = options;
        if !self.open && !self.input.focus_handle(cx).is_focused(window) {
            self.show_value(window, cx);
        }
        cx.notify();
    }

    pub fn text(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    pub fn set_text(
        &mut self,
        text: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.write(text.into(), window, cx);
        cx.notify();
    }

    fn write(&self, text: SharedString, window: &mut Window, cx: &mut App) {
        self.input
            .update(cx, |input, cx| input.set_value(text, window, cx));
    }

    /// The label of the selected option, if there can be only one.
    fn value_label(&self) -> SharedString {
        match self.values.first() {
            Some(value) if !self.multiple => self.label_of(value),
            _ => SharedString::default(),
        }
    }

    fn show_value(&self, window: &mut Window, cx: &mut App) {
        self.write(self.value_label(), window, cx);
    }

    fn label_of(&self, value: &SharedString) -> SharedString {
        [&self.loaded, &self.options, &self.chosen]
            .into_iter()
            .flatten()
            .find(|option| option.value == *value)
            .map_or_else(|| value.clone(), |option| option.label.clone())
    }

    /// The options that fit the text.
    fn shown(&self, cx: &App) -> Vec<Choice> {
        if self.load.is_some() && self.loading != Loading::Idle {
            return grouped(&self.loaded);
        }
        let text = self.text(cx);
        let query = text.trim().to_lowercase();
        if query.is_empty() || text == self.value_label() {
            return grouped(&self.options);
        }
        let fits = |option: &&Choice| {
            option.label.to_lowercase().contains(&query)
                || option
                    .description
                    .as_ref()
                    .is_some_and(|text| text.to_lowercase().contains(&query))
        };
        grouped(
            &self
                .options
                .iter()
                .filter(fits)
                .cloned()
                .collect::<Vec<_>>(),
        )
    }

    /// Whether the list is on the screen. Before the first search there can be nothing to show.
    fn is_open(&self) -> bool {
        let waits = self.load.is_some() && self.loading == Loading::Idle && self.options.is_empty();
        self.open && !waits
    }

    /// The text in place of the options.
    fn message(&self) -> &'static str {
        match self.loading {
            Loading::Pending => self.labels.loading,
            Loading::Failed => self.labels.load_error,
            _ => self.labels.no_results,
        }
    }

    /// Reads the number of results to screen readers after the text changed.
    fn status(&self, cx: &App) -> SharedString {
        let text = self.text(cx);
        let searching = !text.trim().is_empty() && text != self.value_label();
        if !self.announcement.is_empty() || !self.is_open() || !searching {
            return self.announcement.clone();
        }
        match self.shown(cx).len() {
            0 => self.message().into(),
            count => (self.labels.results)(count).into(),
        }
    }

    fn highlight(&mut self, options: &[Choice], active: Option<usize>, cx: &mut Context<Self>) {
        self.active = active;
        if let Some(active) = active {
            reveal(options, active, &self.scroll);
        }
        cx.notify();
    }

    fn open(&mut self, forward: bool, window: &mut Window, cx: &mut Context<Self>) {
        if self.loading == Loading::Failed {
            self.start_search(window, cx);
        }
        let options = self.shown(cx);
        let selected = self
            .values
            .last()
            .filter(|_| !self.multiple)
            .and_then(|value| options.iter().position(|option| option.value == *value));
        self.highlight(
            &options,
            selected.or_else(|| step(&options, None, forward)),
            cx,
        );
        self.open = true;
    }

    /// Up and Down.
    fn step(&mut self, forward: bool, window: &mut Window, cx: &mut Context<Self>) {
        if !self.is_open() {
            self.open(forward, window, cx);
        } else {
            let options = self.shown(cx);
            self.highlight(&options, step(&options, self.active, forward), cx);
        }
        self.announce_active(cx);
    }

    /// A screen reader reads the text field, which has the focus. So the highlighted option is an announcement.
    fn announce_active(&mut self, cx: &App) {
        if let Some(option) = self
            .active
            .and_then(|active| self.shown(cx).get(active).cloned())
        {
            self.announcement = option.label;
        }
    }

    fn text_changed(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if let Some(max) = self.max_length {
            let text = self.text(cx);
            if let Some((end, _)) = text.char_indices().nth(max) {
                self.write(SharedString::new(&text[..end]), window, cx);
            }
        }
        self.announcement = SharedString::default();
        if !self.multiple && self.text(cx).is_empty() && !self.values.is_empty() {
            self.values.clear();
            cx.emit(ComboboxEvent::Value);
        }
        self.start_search(window, cx);
        self.open = true;
        let options = self.shown(cx);
        self.highlight(&options, step(&options, None, true), cx);
        cx.emit(ComboboxEvent::Text);
    }

    fn start_search(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let Some(load) = self.load.clone() else {
            return;
        };
        let text = self.text(cx);
        let query = SharedString::new(text.trim());
        self.search = None;
        self.loaded.clear();
        if query.is_empty() {
            self.loading = Loading::Idle;
            return;
        }
        self.loading = Loading::Pending;
        self.search = Some(cx.spawn_in(window, async move |state, cx| {
            cx.background_executor()
                .timer(Duration::from_millis(250))
                .await;
            let Ok(options) = cx.update(|_, cx| load(query, cx)) else {
                return;
            };
            let options = options.await;
            state
                .update(cx, |state, cx| {
                    state.loading = match options {
                        Some(_) => Loading::Loaded,
                        None => Loading::Failed,
                    };
                    state.loaded = options.unwrap_or_default();
                    let options = state.shown(cx);
                    state.highlight(&options, step(&options, None, true), cx);
                })
                .ok();
        }));
    }

    fn choose(&mut self, option: &Choice, window: &mut Window, cx: &mut Context<Self>) {
        if option.disabled {
            return;
        }
        self.chosen.retain(|known| known.value != option.value);
        self.chosen.push(option.clone());
        if !self.multiple {
            let changed = self.values.first() != Some(&option.value);
            self.values = vec![option.value.clone()];
            self.open = false;
            self.announcement = SharedString::default();
            self.write(option.label.clone(), window, cx);
            if changed {
                cx.emit(ComboboxEvent::Value);
            }
            cx.notify();
            return;
        }
        let added = !self.values.contains(&option.value);
        self.values = toggled(&self.values, &option.value);
        let message = if added {
            self.labels.added
        } else {
            self.labels.removed
        };
        self.announcement = message(&option.label).into();
        self.write(SharedString::default(), window, cx);
        self.start_search(window, cx);
        // The list shows all options again.
        let options = self.shown(cx);
        let active = options.iter().position(|known| known.value == option.value);
        self.highlight(&options, active, cx);
        cx.emit(ComboboxEvent::Value);
    }

    fn remove(&mut self, index: usize, cx: &mut Context<Self>) {
        let value = self.values.remove(index);
        self.announcement = (self.labels.removed)(&self.label_of(&value)).into();
        cx.emit(ComboboxEvent::Value);
        cx.notify();
    }

    fn clear(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let values = std::mem::take(&mut self.values);
        self.write(SharedString::default(), window, cx);
        self.start_search(window, cx);
        self.open = false;
        self.input.focus_handle(cx).focus(window, cx);
        if !values.is_empty() {
            let labels: Vec<_> = values.iter().map(|value| self.label_of(value)).collect();
            self.announcement = (self.labels.removed)(&labels.join(", ")).into();
            cx.emit(ComboboxEvent::Value);
        }
        cx.notify();
    }

    /// Without a new value the text of the old one comes back.
    fn leave(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.open = false;
        self.announcement = SharedString::default();
        let text = self.text(cx);
        if text.is_empty() || (!self.multiple && self.values.is_empty()) {
            return;
        }
        if text != self.value_label() {
            self.show_value(window, cx);
            self.start_search(window, cx);
        }
    }
}

impl Focusable for ComboboxState {
    fn focus_handle(&self, cx: &App) -> FocusHandle {
        self.input.focus_handle(cx)
    }
}

/// Selects one or several options of a list that a text filters. For a short list, use a [`crate::Select`].
#[derive(IntoElement)]
pub struct Combobox {
    state: Entity<ComboboxState>,
    props: FieldProps,
    placeholder: SharedString,
    clearable: bool,
}

field_props!(Combobox);

impl Combobox {
    pub fn new(state: &Entity<ComboboxState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            placeholder: SharedString::default(),
            clearable: false,
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = placeholder.into();
        self
    }

    /// Shows a button that removes the value and the text.
    pub fn clearable(mut self, clearable: bool) -> Self {
        self.clearable = clearable;
        self
    }
}

impl RenderOnce for Combobox {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let id = self.state.entity_id();
        let disabled = self.props.is_disabled();
        let size = self.props.size;
        let state = self.state.read(cx);
        let open = state.is_open() && !disabled;
        let options: Rc<[Choice]> = state.shown(cx).into();
        let values = state.values.clone();
        let (multiple, active, labels) = (state.multiple, state.active, state.labels);
        let (scroll, bounds, message) = (state.scroll.clone(), state.bounds, state.message());
        let status = state.status(cx);
        let empty = values.is_empty() && state.text(cx).is_empty();
        let input = state.input.clone();
        let chip_items: Vec<Chip> = if multiple {
            values
                .iter()
                .map(|value| {
                    let label = state.label_of(value);
                    Chip {
                        remove_label: (labels.remove)(&label).into(),
                        label,
                    }
                })
                .collect()
        } else {
            Vec::new()
        };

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
                    .with_label(Some(name.clone()))
                    .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        let ring = focus.is_focused(window);
        let chips = chips(
            id,
            chip_items,
            &focus,
            disabled,
            {
                let state = self.state.clone();
                move |index, _, cx| state.update(cx, |state, cx| state.remove(index, cx))
            },
            window,
            cx,
        );
        let clear = (self.clearable && !disabled && !empty).then(|| {
            input_action(
                InputAction {
                    id: ("combobox-clear", id).into(),
                    label: format!("{} {}", labels.clear, self.props.plain_name()).into(),
                    icon: icons::CROSS,
                    pressed: None,
                    disabled,
                    size: Size::Sm,
                    icon_size: Some(10.),
                },
                {
                    let state = self.state.clone();
                    move |window, cx| state.update(cx, |state, cx| state.clear(window, cx))
                },
                window,
                cx,
            )
        });

        let open_list = {
            let state = self.state.clone();
            move |window: &mut Window, cx: &mut App| {
                state.update(cx, |state, cx| {
                    if !disabled && !state.is_open() {
                        state.open(true, window, cx);
                    }
                });
            }
        };
        let jump = |last: bool| {
            let (state, options) = (self.state.clone(), options.clone());
            move |cx: &mut App| {
                if open {
                    cx.stop_propagation();
                    state.update(cx, |state, cx| {
                        state.highlight(&options, step(&options, None, !last), cx);
                        state.announce_active(cx);
                    });
                }
            }
        };
        let (home, end) = (jump(false), jump(true));
        let frame = InputBase::new(("combobox", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let control = control_box(frame, size, self.props.is_invalid(), disabled, &theme)
            .on_mouse_down(MouseButton::Left, {
                let (focus, open_list) = (focus.clone(), open_list.clone());
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                        open_list(window, cx);
                    }
                }
            })
            .on_action({
                let state = self.state.clone();
                move |_: &SelectUp, window, cx| {
                    state.update(cx, |state, cx| state.step(false, window, cx));
                }
            })
            .on_action({
                let state = self.state.clone();
                move |_: &SelectDown, window, cx| {
                    state.update(cx, |state, cx| state.step(true, window, cx));
                }
            })
            .capture_action(move |_: &MoveHome, _, cx| home(cx))
            .capture_action(move |_: &MoveEnd, _, cx| end(cx))
            .on_action({
                let state = self.state.clone();
                let option = active.and_then(|active| options.get(active)).cloned();
                move |_: &Enter, window, cx| {
                    state.update(cx, |state, cx| match &option {
                        Some(option) if open => state.choose(option, window, cx),
                        // The person waits for the options, not for the form.
                        _ if open && state.loading == Loading::Pending => {}
                        _ => cx.propagate(),
                    });
                }
            })
            .on_action({
                let state = self.state.clone();
                move |_: &Backspace, _, cx| {
                    state.update(cx, |state, cx| match state.values.len().checked_sub(1) {
                        Some(last) if state.multiple && state.text(cx).is_empty() => {
                            state.remove(last, cx);
                        }
                        _ => cx.propagate(),
                    });
                }
            })
            .when(!disabled, |this| this.cursor(CursorStyle::IBeam));
        let text = div()
            .flex_1()
            .min_w_0()
            .capture_any_mouse_down(move |_, window, cx| open_list(window, cx))
            .child(input);
        let control = if multiple {
            control
                .flex_wrap()
                .gap_x(length(metrics.space_1))
                .gap_y(row_gap(&theme))
                .pl(length(metrics.space_1))
                .pr(length(metrics.space_8))
                .py(length(metrics.control_padding_block_sm))
                .children(chips)
                .child(
                    text.flex_basis(length(64.))
                        .min_w(length(64.))
                        .px(length(metrics.space_2))
                        .py(length(metrics.control_padding_block_md / 2.)),
                )
        } else {
            control
                .gap(length(metrics.space_2))
                .pl(length(metrics.space_3))
                .pr(length(metrics.space_8))
                .py(length(control_padding(size, &theme)))
                .child(text)
        }
        .children(clear.map(|clear| div().flex_none().mr(length(metrics.space_1)).child(clear)))
        .child(
            div()
                .absolute()
                .top_0()
                .bottom_0()
                .right(length(metrics.space_3))
                .flex()
                .items_center()
                .text_color(color(palette.text_muted))
                .child(Icon::new(icons::CHEVRON_DOWN).size(10.)),
        );
        let mut popup = Popup::new(
            ("combobox-popup", id),
            div()
                .w_full()
                .on_prepaint({
                    let state = self.state.clone();
                    move |bounds, _, cx| state.update(cx, |state, _| state.bounds = bounds)
                })
                .child(focus_ring(control, ring, length(metrics.radius_md), &theme)),
        )
        .offset(length(metrics.space_1).to_pixels(window.rem_size()))
        .w_full();
        if open {
            let list = option_list(
                OptionList {
                    id: ("combobox-list", id).into(),
                    label: self.props.plain_name(),
                    options: &options,
                    active,
                    selected: &values,
                    multiple,
                    message: message.into(),
                    scroll,
                    width: bounds.size.width,
                    on_highlight: Rc::new({
                        let state = self.state.clone();
                        move |index, _, cx| {
                            state.update(cx, |state, cx| {
                                state.active = Some(index);
                                cx.notify();
                            });
                        }
                    }),
                    on_choose: Rc::new({
                        let (state, options) = (self.state.clone(), options.clone());
                        move |index, window, cx| {
                            state.update(cx, |state, cx| {
                                state.choose(&options[index], window, cx);
                            });
                        }
                    }),
                },
                window,
                cx,
            )
            .on_mouse_down_out({
                let state = self.state.clone();
                move |event, window, cx| {
                    state.update(cx, |state, cx| {
                        if !state.bounds.contains(&event.position) {
                            state.leave(window, cx);
                            cx.notify();
                        }
                    });
                }
            });
            popup = popup.content(list);
        }
        let root = base::Combobox::new(("combobox-root", id))
            .w_full()
            .open(open)
            .disabled(disabled)
            .content_focus_handle(&focus)
            .accessibility_label(name)
            .on_open_change({
                let state = self.state.clone();
                move |open, window, cx| {
                    state.update(cx, |state, cx| {
                        if open {
                            state.open(true, window, cx);
                        } else {
                            state.open = false;
                            cx.notify();
                        }
                    });
                }
            })
            .child(popup);
        let field = self.props.field(Some(&focus));
        let field = if multiple { field.tall(&theme) } else { field };
        field
            .child(root)
            .child(announcement(("combobox", id).into(), status))
    }
}
