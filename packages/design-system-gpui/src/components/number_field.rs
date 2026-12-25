use std::rc::Rc;

use gpui::{
    AnyElement, App, AppContext as _, CursorStyle, DragMoveEvent, ElementId, Empty, Entity,
    FocusHandle, InteractiveElement as _, IntoElement, MouseButton, MouseDownEvent,
    ParentElement as _, Pixels, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Subscription, TextAlign, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::{self, TestSupportExt as _};

use crate::{
    components::{
        copy::announcement,
        field::{FieldProps, control_padding, field_props},
        typed_input::{
            Handlers, InputOptions, Rules, TypedInput, typed_control, typed_input, typed_keys,
        },
    },
    focus_ring::focus_ring,
    focus_target::{focus_target, forward_focus},
    icon::Icon,
    icons,
    number::{NumberRules, calculate, parse, scale_steps},
    theme::{ROOT_FONT_SIZE, Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// How far the pointer moves for one step.
const PIXELS_PER_STEP: f32 = 4.;

/// A number that a person types, or changes with the arrow keys and the step buttons.
#[derive(IntoElement)]
pub struct NumberField {
    id: ElementId,
    props: FieldProps,
    value: Option<Option<f64>>,
    default_value: Option<f64>,
    rules: NumberRules,
    any_step: bool,
    leading: Option<AnyElement>,
    unit: Option<SharedString>,
    show_step_buttons: bool,
    calculate: bool,
    scrub: bool,
    mixed: bool,
    decrement_label: SharedString,
    increment_label: SharedString,
    mixed_label: SharedString,
    handlers: Handlers<Option<f64>>,
    focus_target: Option<FocusHandle>,
}

focus_target!(NumberField);

field_props!(NumberField);

impl NumberField {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            props: FieldProps::default(),
            value: None,
            default_value: None,
            rules: NumberRules::default(),
            any_step: false,
            leading: None,
            unit: None,
            show_step_buttons: true,
            calculate: false,
            scrub: false,
            mixed: false,
            decrement_label: "Decrease".into(),
            increment_label: "Increase".into(),
            mixed_label: "Different values".into(),
            handlers: Handlers::default(),
            focus_target: None,
        }
    }

    /// Sets the number from outside. Update it in [`NumberField::on_value_change`]. `None` is an empty field.
    pub fn value(mut self, value: Option<f64>) -> Self {
        self.value = Some(value);
        self
    }

    /// The first number, when the field keeps it.
    pub fn default_value(mut self, value: f64) -> Self {
        self.default_value = Some(value);
        self
    }

    pub fn min(mut self, min: f64) -> Self {
        self.rules.min = Some(min);
        self
    }

    pub fn max(mut self, max: f64) -> Self {
        self.rules.max = Some(max);
        self
    }

    /// The size of a step. The default is 1.
    pub fn step(mut self, step: f64) -> Self {
        self.rules.step = Some(step);
        self
    }

    /// Accepts every number. A step is 1.
    pub fn any_step(mut self) -> Self {
        self.any_step = true;
        self
    }

    /// Rounds a changed number to this number of decimals.
    pub fn maximum_fraction_digits(mut self, digits: usize) -> Self {
        self.rules.maximum_fraction_digits = Some(digits);
        self
    }

    /// A short text or an icon before the number.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// The unit after the number.
    pub fn unit(mut self, unit: impl Into<SharedString>) -> Self {
        self.unit = Some(unit.into());
        self
    }

    /// Shows a button at each side. The default is `true`.
    pub fn show_step_buttons(mut self, show_step_buttons: bool) -> Self {
        self.show_step_buttons = show_step_buttons;
        self
    }

    /// Accepts calculations such as `1920 / 2`.
    pub fn calculate(mut self, calculate: bool) -> Self {
        self.calculate = calculate;
        self
    }

    /// The label and the leading content change the number when a person drags them.
    pub fn scrub(mut self, scrub: bool) -> Self {
        self.scrub = scrub;
        self
    }

    /// The field shows several different values until the person gives one. Steps start from
    /// [`NumberField::value`].
    pub fn mixed(mut self, mixed: bool) -> Self {
        self.mixed = mixed;
        self
    }

    pub fn decrement_label(mut self, label: impl Into<SharedString>) -> Self {
        self.decrement_label = label.into();
        self
    }

    pub fn increment_label(mut self, label: impl Into<SharedString>) -> Self {
        self.increment_label = label.into();
        self
    }

    /// The text for screen readers when the field is mixed.
    pub fn mixed_label(mut self, label: impl Into<SharedString>) -> Self {
        self.mixed_label = label.into();
        self
    }

    /// Receives each new number, also while the person types or drags. `None` is an empty field.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(Option<f64>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.change = Some(Rc::new(move |value, window, cx| {
            handler(*value, window, cx);
        }));
        self
    }

    /// Receives the number when a change is finished.
    pub fn on_value_commit(
        mut self,
        handler: impl Fn(Option<f64>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.commit = Some(Rc::new(move |value, window, cx| {
            handler(*value, window, cx);
        }));
        self
    }
}

#[derive(Clone)]
struct NumberTexts {
    rules: NumberRules,
    calculate: bool,
    /// Steps of an empty field start here.
    start: Option<f64>,
}

impl Rules for NumberTexts {
    type Value = Option<f64>;

    fn text(&self, value: &Option<f64>) -> String {
        value.map(|value| value.to_string()).unwrap_or_default()
    }

    fn read(&self, text: &str) -> Option<Option<f64>> {
        if self.calculate {
            return None;
        }
        if text.trim().is_empty() {
            return Some(None);
        }
        parse(text)
            .filter(|value| self.rules.settle(*value) == *value)
            .map(Some)
    }

    fn finish(&self, text: &str) -> Option<Option<f64>> {
        if text.trim().is_empty() {
            return Some(None);
        }
        let value = if self.calculate {
            calculate(text)
        } else {
            parse(text)
        };
        value.map(|value| Some(self.rules.settle(value)))
    }

    fn step(&self, value: &Option<f64>, steps: f64) -> Option<Option<f64>> {
        Some(Some(self.rules.step(value.or(self.start), steps)))
    }
}

type NumberInput = Entity<TypedInput<NumberTexts>>;

/// A drag that changes the number.
#[derive(Default)]
struct Scrub {
    x: Pixels,
    /// The number at the start of the drag.
    start: Option<Option<f64>>,
    /// Escape ends the drag, although the button is still down.
    cancelled: bool,
    _escape: Option<Subscription>,
}

struct Scrubbing(ElementId);

impl RenderOnce for NumberField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.props.is_disabled();
        let rules = NumberRules {
            step: (!self.any_step).then(|| self.rules.step.unwrap_or(1.)),
            free: self.calculate,
            ..self.rules
        };
        let texts = NumberTexts {
            rules,
            calculate: self.calculate,
            start: self.value.flatten().filter(|_| self.mixed),
        };
        let value = if self.mixed { Some(None) } else { self.value };
        let state = typed_input(
            &self.id,
            texts,
            value,
            self.default_value,
            self.handlers,
            window,
            cx,
        );
        let current = *state.read(cx).value();
        let mixed = self.mixed && current.is_none();

        // gpui cannot give a text input a description of its value, so the name has the unit.
        let mut name = self.props.text_input_name().to_string();
        for text in [self.unit.clone(), mixed.then(|| self.mixed_label.clone())]
            .into_iter()
            .flatten()
        {
            name = format!("{name}, {text}");
        }
        let (control, focus) = typed_control(
            &state,
            &self.props,
            InputOptions {
                role: Role::SpinButton,
                name: name.into(),
                placeholder: if mixed { "–".into() } else { "".into() },
                disabled,
            },
            window,
            cx,
        );
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let ring = focus.is_focused(window);
        let size = self.props.size;
        let height = theme.control_height(size).0 * ROOT_FONT_SIZE;
        let message = window.use_keyed_state((self.id.clone(), "message"), cx, |_, _| {
            SharedString::default()
        });
        if !ring && !message.read(cx).is_empty() {
            message.update(cx, |message, _| *message = SharedString::default());
        }

        let step_button = |up: bool| {
            let (key, label, icon, steps) = if up {
                ("increment", &self.increment_label, icons::STEP_UP, 1.)
            } else {
                ("decrement", &self.decrement_label, icons::STEP_DOWN, -1.)
            };
            let at_limit = current.is_some_and(|value| rules.step(Some(value), steps) == value);
            let locked = disabled || at_limit;
            let (state, focus, message) = (state.clone(), focus.clone(), message.clone());
            let radius = length(metrics.radius_md - 1.);
            base::Button::new((self.id.clone(), key))
                .accessibility_label(SharedString::from(format!(
                    "{label} {}",
                    self.props.plain_name()
                )))
                .focusable(false)
                .disabled(locked)
                .flex_none()
                .w(length(height))
                .h_full()
                .min_h(length(height - 2.))
                .border_color(color(palette.border))
                .map(|this| {
                    if up {
                        this.border_l_1().rounded_r(radius)
                    } else {
                        this.border_r_1().rounded_l(radius)
                    }
                })
                .text_color(if locked {
                    color(palette.text_subtle).opacity(0.55)
                } else {
                    color(palette.text_muted)
                })
                .cursor(if locked {
                    CursorStyle::OperationNotAllowed
                } else {
                    CursorStyle::PointingHand
                })
                .when(!locked, |this| {
                    this.hover(|style| {
                        style
                            .bg(color(palette.accent_soft))
                            .text_color(color(palette.accent))
                    })
                })
                .on_click(move |_, window, cx| {
                    focus.focus(window, cx);
                    let text = state.update(cx, |state, cx| {
                        state.step(steps, window, cx).then(|| {
                            state.commit(window, cx);
                            state.value().map(|value| value.to_string())
                        })
                    });
                    if let Some(text) = text.flatten() {
                        message.write(cx, text.into());
                    }
                })
                .child(Icon::new(icon).size(12.8 * metrics.density_scale))
        };
        let buttons = self.show_step_buttons;
        let decrement = buttons.then(|| step_button(false));
        let increment = buttons.then(|| step_button(true));

        let scrub = (self.scrub && !disabled).then(|| {
            window.use_keyed_state((self.id.clone(), "scrub"), cx, |_, _| Scrub::default())
        });
        let has_leading = self.leading.is_some();
        let leading = self.leading.map(|leading| {
            let leading = div()
                .flex()
                .flex_none()
                .items_center()
                .justify_center()
                .min_w(length(metrics.icon_6))
                .pl(length(metrics.space_1))
                .text_color(color(palette.text_muted))
                .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                .child(leading);
            match &scrub {
                Some(scrub) => {
                    scrub_handle(leading, (self.id.clone(), "leading").into(), scrub, &state)
                }
                None => leading.into_any_element(),
            }
        });
        let input = state.read(cx).input.clone();
        input.update(cx, |input, cx| {
            input.set_text_align(
                if buttons {
                    TextAlign::Center
                } else {
                    TextAlign::Left
                },
                cx,
            );
        });
        let (space_1, space_2) = (length(metrics.space_1), length(metrics.space_2));
        let control = control
            .items_stretch()
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .children(decrement)
            .children(leading)
            .child(
                div()
                    .flex()
                    .flex_1()
                    .min_w_0()
                    .items_center()
                    .py(length(control_padding(size, &theme)))
                    .pl(if has_leading { space_1 } else { space_2 })
                    .pr(if self.unit.is_some() {
                        space_1
                    } else {
                        space_2
                    })
                    .when(!disabled, |this| this.cursor(CursorStyle::IBeam))
                    .child(div().flex_1().min_w_0().child(input)),
            )
            .children(self.unit.map(|unit| {
                div()
                    .flex()
                    .flex_none()
                    .items_center()
                    .pr(space_2)
                    .text_color(color(palette.text_muted))
                    .child(unit)
            }))
            .children(increment);

        let label_handle = scrub.map(|scrub| {
            let (id, state) = (self.id.clone(), state.clone());
            Box::new(move |label| scrub_handle(label, (id, "label").into(), &scrub, &state))
                as Box<dyn FnOnce(gpui::Div) -> AnyElement>
        });
        let message = message.read(cx).clone();
        let control = focus_ring(control, ring, length(metrics.radius_md), &theme);
        self.props
            .field(Some(&focus))
            .label_handle(label_handle)
            .child(typed_keys(&state, disabled, control))
            .when(!message.is_empty(), |this| {
                this.child(announcement(self.id, message))
            })
    }
}

/// A part of the field that changes the number when a person drags it.
fn scrub_handle(
    element: gpui::Div,
    id: ElementId,
    scrub: &Entity<Scrub>,
    state: &NumberInput,
) -> AnyElement {
    let finish = {
        let (scrub, state) = (scrub.clone(), state.clone());
        move |window: &mut Window, cx: &mut App| {
            let dragged = scrub.update(cx, |scrub, _| std::mem::take(scrub).start.is_some());
            if dragged {
                state.update(cx, |state, cx| state.commit(window, cx));
            }
        }
    };
    element
        .id(id.clone())
        .test_support()
        .cursor(CursorStyle::ResizeLeftRight)
        .on_mouse_down(MouseButton::Left, {
            let scrub = scrub.clone();
            move |event: &MouseDownEvent, window, cx| {
                window.prevent_default();
                scrub.update(cx, |scrub, _| {
                    *scrub = Scrub {
                        x: event.position.x,
                        ..Default::default()
                    };
                });
            }
        })
        .on_click({
            let state = state.clone();
            move |_, window, cx| {
                let input = state.read(cx).input.clone();
                input.update(cx, |input, cx| input.focus(window, cx));
            }
        })
        .on_drag(Scrubbing(id.clone()), |_, _, _, cx| cx.new(|_| Empty))
        .on_drag_move({
            let (scrub, state) = (scrub.clone(), state.clone());
            move |event: &DragMoveEvent<Scrubbing>, window, cx| {
                if event.drag(cx).0 != id || scrub.read(cx).cancelled {
                    return;
                }
                let distance = event.event.position.x - scrub.read(cx).x;
                let steps = (f32::from(distance) / PIXELS_PER_STEP).trunc();
                if steps == 0. {
                    return;
                }
                if scrub.read(cx).start.is_none() {
                    state.update(cx, |state, cx| state.finish(window, cx));
                    let start = *state.read(cx).value();
                    let escape = cancel_on_escape(&scrub, &state, cx);
                    scrub.update(cx, |scrub, _| {
                        scrub.start = Some(start);
                        scrub._escape = Some(escape);
                    });
                }
                scrub.update(cx, |scrub, _| scrub.x += gpui::px(steps * PIXELS_PER_STEP));
                let steps = scale_steps(f64::from(steps), &event.event.modifiers);
                state.update(cx, |state, cx| state.step(steps, window, cx));
            }
        })
        .on_mouse_up(MouseButton::Left, {
            let finish = finish.clone();
            move |_, window, cx| finish(window, cx)
        })
        .on_mouse_up_out(MouseButton::Left, move |_, window, cx| finish(window, cx))
        .into_any_element()
}

fn cancel_on_escape(scrub: &Entity<Scrub>, state: &NumberInput, cx: &mut App) -> Subscription {
    let (scrub, state) = (scrub.downgrade(), state.clone());
    cx.intercept_keystrokes(move |event, window, cx| {
        if event.keystroke.key != "escape" {
            return;
        }
        let start = scrub.update(cx, |scrub, _| {
            scrub.cancelled = true;
            scrub.start.take()
        });
        if let Ok(Some(start)) = start {
            cx.stop_propagation();
            state.update(cx, |state, cx| {
                state.set(start, window, cx);
                state.commit(window, cx);
            });
        }
    })
}
