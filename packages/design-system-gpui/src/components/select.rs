use std::rc::Rc;

use gpui::{
    App, Bounds, Context, ElementId, Entity, FocusHandle, InteractiveElement as _, IntoElement,
    KeyDownEvent, MouseButton, ParentElement as _, Pixels, RenderOnce, ScrollHandle, SharedString,
    StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
};
use gpui_kit::base::{
    self, ElementExt as _, Popup,
    actions::{SelectDown, SelectUp},
};

use crate::{
    components::{
        choice::Choice,
        field::{FieldProps, control_box, control_padding, field_props},
        option_list::{OptionList, grouped, option_list, reveal, step},
        radio_group::ValueHandler,
        rows::Typeahead,
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    icon::Icon,
    icons,
    theme::{Theme, color, length},
};

/// Selects one of several options in a list that opens. Use a [`crate::Combobox`] to search the options.
#[derive(IntoElement)]
pub struct Select {
    id: ElementId,
    props: FieldProps,
    options: Vec<Choice>,
    value: Option<SharedString>,
    default_value: Option<SharedString>,
    placeholder: Option<SharedString>,
    on_value_change: Option<ValueHandler>,
    focus_target: Option<FocusHandle>,
}

focus_target!(Select);

field_props!(Select);

impl Select {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            props: FieldProps::default(),
            options: Vec::new(),
            value: None,
            default_value: None,
            placeholder: None,
            on_value_change: None,
            focus_target: None,
        }
    }

    pub fn options<T: Into<Choice>>(mut self, options: impl IntoIterator<Item = T>) -> Self {
        self.options = options.into_iter().map(Into::into).collect();
        self
    }

    /// Sets the value from outside. Update it in [`Select::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first value, when the select keeps it. Without a value and a placeholder it is the first option.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = Some(value.into());
        self
    }

    /// The text without a value.
    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }
}

struct SelectState {
    open: bool,
    active: Option<usize>,
    trigger: FocusHandle,
    list: FocusHandle,
    scroll: ScrollHandle,
    bounds: Bounds<Pixels>,
    typeahead: Typeahead,
    _focus_out: Subscription,
}

impl SelectState {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let list = cx.focus_handle();
        let focus_out = cx.on_focus_out(&list, window, |state, _, _, cx| {
            state.open = false;
            cx.notify();
        });
        Self {
            open: false,
            active: None,
            trigger: cx.focus_handle(),
            list,
            scroll: ScrollHandle::new(),
            bounds: Bounds::default(),
            typeahead: Typeahead::default(),
            _focus_out: focus_out,
        }
    }

    fn highlight(&mut self, options: &[Choice], active: Option<usize>, cx: &mut Context<Self>) {
        self.active = active;
        if let Some(active) = active {
            reveal(options, active, &self.scroll);
        }
        cx.notify();
    }

    fn set_open(&mut self, open: bool, window: &mut Window, cx: &mut Context<Self>) {
        self.open = open;
        if open {
            self.list.focus(window, cx);
        } else {
            // `base::Select` focuses the list after Enter.
            let trigger = self.trigger.clone();
            window.defer(cx, move |window, cx| trigger.focus(window, cx));
        }
        cx.notify();
    }
}

impl RenderOnce for Select {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.props.is_disabled();
        let options: Rc<[Choice]> = grouped(&self.options).into();
        let first = || match (&self.placeholder, self.options.first()) {
            (None, Some(first)) => first.value.clone(),
            _ => SharedString::default(),
        };
        let default = || self.default_value.clone().unwrap_or_else(first);
        let (current, set) = value(&self.id, self.value.clone(), default, window, cx);
        let selected = options.iter().position(|option| option.value == current);
        let label = selected.map(|index| options[index].label.clone());

        let state: Entity<SelectState> =
            window.use_keyed_state((self.id.clone(), "select"), cx, SelectState::new);
        let SelectState {
            open,
            active,
            trigger,
            list,
            scroll,
            bounds,
            ..
        } = state.read(cx);
        let (open, active, bounds) = (*open && !disabled, *active, *bounds);
        let (trigger, list, scroll) = (trigger.clone(), list.clone(), scroll.clone());

        let change = {
            let (options, on_value_change) = (options.clone(), self.on_value_change);
            let current = current.clone();
            Rc::new(move |index: usize, window: &mut Window, cx: &mut App| {
                let value = &options[index].value;
                if *value != current && !options[index].disabled {
                    set(value.clone(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(value, window, cx);
                    }
                }
            })
        };
        let choose = {
            let (state, change) = (state.clone(), change.clone());
            Rc::new(move |index: usize, window: &mut Window, cx: &mut App| {
                state.update(cx, |state, cx| state.set_open(false, window, cx));
                change(index, window, cx);
            })
        };
        let set_open = {
            let (state, options) = (state.clone(), options.clone());
            Rc::new(move |open: bool, window: &mut Window, cx: &mut App| {
                state.update(cx, |state, cx| {
                    if open {
                        let active = selected.or_else(|| step(&options, None, true));
                        state.highlight(&options, active, cx);
                    }
                    state.set_open(open, window, cx);
                });
            })
        };

        let shown = label
            .clone()
            .or(self.placeholder.clone())
            .unwrap_or_default();
        let control = control_box(
            div().id((self.id.clone(), "trigger")),
            self.props.size,
            self.props.is_invalid(),
            disabled,
            &theme,
        )
        .gap(length(metrics.space_2))
        .px(length(metrics.space_3))
        .py(length(control_padding(self.props.size, &theme)))
        .on_mouse_down(MouseButton::Left, |_, window, _| window.prevent_default())
        .on_click({
            let set_open = set_open.clone();
            move |_, window, cx| {
                if !disabled {
                    set_open(!open, window, cx);
                }
            }
        })
        .child(div().flex_1().min_w_0().truncate().child(shown.clone()))
        .child(
            div()
                .flex_none()
                .text_color(color(palette.text))
                .child(Icon::new(icons::TRIANGLE_DOWN).size(10.)),
        );
        forward_focus(self.focus_target.as_ref(), &trigger, window, cx);
        let ring = open || focus_visible(&trigger, window);
        let mut popup = Popup::new(
            (self.id.clone(), "popup"),
            div()
                .w_full()
                .on_prepaint({
                    let state = state.clone();
                    move |bounds, _, cx| state.update(cx, |state, _| state.bounds = bounds)
                })
                .child(focus_ring(control, ring, length(metrics.radius_md), &theme)),
        )
        .offset(length(metrics.space_1).to_pixels(window.rem_size()))
        .w_full();
        if open {
            let highlight = |forward: bool| {
                let (state, options) = (state.clone(), options.clone());
                move |cx: &mut App| {
                    state.update(cx, |state, cx| {
                        let next = step(&options, state.active, forward);
                        state.highlight(&options, next, cx);
                    });
                }
            };
            let (up, down) = (highlight(false), highlight(true));
            let content = option_list(
                OptionList {
                    id: (self.id.clone(), "list").into(),
                    label: self.props.plain_name(),
                    options: &options,
                    active,
                    selected: std::slice::from_ref(&current),
                    multiple: false,
                    message: SharedString::default(),
                    scroll,
                    width: bounds.size.width,
                    on_highlight: Rc::new({
                        let state = state.clone();
                        move |index, _, cx| {
                            state.update(cx, |state, cx| {
                                state.active = Some(index);
                                cx.notify();
                            });
                        }
                    }),
                    on_choose: choose.clone(),
                },
                window,
                cx,
            )
            .track_focus(&list)
            .on_action(move |_: &SelectUp, _, cx| up(cx))
            .on_action(move |_: &SelectDown, _, cx| down(cx))
            .on_key_down({
                let (state, options) = (state.clone(), options.clone());
                move |event: &KeyDownEvent, _, cx| {
                    let used = state.update(cx, |state, cx| {
                        let found = match event.keystroke.key.as_str() {
                            "home" => step(&options, None, true),
                            "end" => step(&options, None, false),
                            _ => find(&mut state.typeahead, event, &options, state.active),
                        };
                        if found.is_some() {
                            state.highlight(&options, found, cx);
                        }
                        found.is_some()
                    });
                    if used {
                        cx.stop_propagation();
                    }
                }
            })
            .on_mouse_down_out({
                let state = state.clone();
                move |event, _, cx| {
                    state.update(cx, |state, cx| {
                        // A click at the select closes the list too.
                        if !state.bounds.contains(&event.position) {
                            state.open = false;
                            cx.notify();
                        }
                    });
                }
            });
            popup = popup.content(content);
        }
        let mut control = base::Select::new(self.id.clone())
            .w_full()
            .open(open)
            .disabled(disabled)
            .focus_handle(&trigger)
            .content_focus_handle(&list)
            .accessibility_label(self.props.text_input_name())
            .accessibility_value(shown)
            .on_open_change(move |open, window, cx| set_open(open, window, cx))
            .child(popup);
        if let Some(active) = active {
            control = control.on_confirm(move |window, cx| choose(active, window, cx));
        }
        // A letter changes the value of a closed select.
        let control = div().w_full().child(control).on_key_down({
            let trigger = trigger.clone();
            move |event: &KeyDownEvent, window, cx| {
                if disabled || !trigger.is_focused(window) {
                    return;
                }
                let found = state.update(cx, |state, _| {
                    find(&mut state.typeahead, event, &options, selected)
                });
                if let Some(found) = found {
                    cx.stop_propagation();
                    change(found, window, cx);
                }
            }
        });
        self.props.field(Some(&trigger)).child(control)
    }
}

fn find(
    typeahead: &mut Typeahead,
    event: &KeyDownEvent,
    options: &[Choice],
    current: Option<usize>,
) -> Option<usize> {
    let labels: Vec<SharedString> = options
        .iter()
        // Nothing starts with a line break.
        .map(|option| {
            if option.disabled {
                "\n".into()
            } else {
                option.label.clone()
            }
        })
        .collect();
    typeahead.find(&event.keystroke, &labels, current)
}
