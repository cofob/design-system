use std::rc::Rc;

use gpui::{
    App, CursorStyle, ElementId, FocusHandle, Focusable as _, InteractiveElement as _, IntoElement,
    KeyDownEvent, MouseButton, ParentElement as _, RenderOnce, Role, SharedString, Styled as _,
    Window, div, prelude::FluentBuilder as _,
};
use jiff::civil::Date;

use crate::{
    components::{
        date_month::{Month, month},
        field::{FieldProps, control_padding, field_props},
        field_popup::{FieldPopup, field_popup},
        input_action::{InputAction, input_action},
        typed_input::{Handlers, InputOptions, Rules, typed_control, typed_input, typed_keys},
    },
    focus_ring::focus_ring,
    focus_target::{focus_target, forward_focus},
    icons,
    theme::{Theme, length},
};

/// The texts of the calendar of a [`DateField`].
#[derive(Clone, Copy)]
pub struct DateFieldLabels {
    pub calendar: &'static str,
    pub previous: &'static str,
    pub next: &'static str,
    pub today: &'static str,
    pub months: [&'static str; 12],
    /// The first one is Monday.
    pub weekdays: [&'static str; 7],
}

impl Default for DateFieldLabels {
    fn default() -> Self {
        Self {
            calendar: "Calendar",
            previous: "Previous",
            next: "Next",
            today: "Today",
            months: [
                "January",
                "February",
                "March",
                "April",
                "May",
                "June",
                "July",
                "August",
                "September",
                "October",
                "November",
                "December",
            ],
            weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        }
    }
}

/// A date that a person types or selects in a calendar. A date is an ISO string such as `2026-08-01`, and an empty
/// string is an empty field.
#[derive(IntoElement)]
pub struct DateField {
    id: ElementId,
    props: FieldProps,
    value: Option<SharedString>,
    default_value: SharedString,
    min: SharedString,
    max: SharedString,
    labels: DateFieldLabels,
    handlers: Handlers<SharedString>,
    focus_target: Option<FocusHandle>,
}

focus_target!(DateField);

field_props!(DateField);

impl DateField {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            props: FieldProps::default(),
            value: None,
            default_value: SharedString::default(),
            min: SharedString::default(),
            max: SharedString::default(),
            labels: DateFieldLabels::default(),
            handlers: Handlers::default(),
            focus_target: None,
        }
    }

    /// Sets the date from outside. Update it in [`DateField::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first date, when the field keeps it.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = value.into();
        self
    }

    /// The first possible date.
    pub fn min(mut self, min: impl Into<SharedString>) -> Self {
        self.min = min.into();
        self
    }

    /// The last possible date.
    pub fn max(mut self, max: impl Into<SharedString>) -> Self {
        self.max = max.into();
        self
    }

    pub fn labels(mut self, labels: DateFieldLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Receives each complete date.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.change = Some(Rc::new(handler));
        self
    }
}

#[derive(Clone, Copy)]
struct Dates {
    min: Option<Date>,
    max: Option<Date>,
}

impl Dates {
    fn limit(&self, date: Date) -> Date {
        let date = self.max.map_or(date, |max| date.min(max));
        self.min.map_or(date, |min| date.max(min))
    }
}

/// Reads `2026-08-01`, `2026-8-1`, and `20260801`.
fn parse(text: &str) -> Option<Date> {
    let text = text.trim();
    let parts: Vec<&str> = match text.len() {
        8 if text.bytes().all(|byte| byte.is_ascii_digit()) => {
            vec![&text[..4], &text[4..6], &text[6..]]
        }
        _ => text.split(['-', '.', '/']).collect(),
    };
    let [year, month, day] = parts[..] else {
        return None;
    };
    // A year with two digits is not complete.
    if year.len() != 4 {
        return None;
    }
    Date::new(year.parse().ok()?, month.parse().ok()?, day.parse().ok()?).ok()
}

impl Rules for Dates {
    type Value = SharedString;

    fn text(&self, value: &SharedString) -> String {
        value.to_string()
    }

    fn read(&self, text: &str) -> Option<SharedString> {
        if text.trim().is_empty() {
            return Some(SharedString::default());
        }
        // A shorter text can still become another date.
        parse(text)
            .filter(|date| text.trim().len() == 10 && self.limit(*date) == *date)
            .map(|date| date.to_string().into())
    }

    fn finish(&self, text: &str) -> Option<SharedString> {
        if text.trim().is_empty() {
            return Some(SharedString::default());
        }
        parse(text).map(|date| self.limit(date).to_string().into())
    }
}

impl RenderOnce for DateField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let disabled = self.props.is_disabled();
        let labels = self.labels;
        let rules = Dates {
            min: parse(&self.min),
            max: parse(&self.max),
        };
        let state = typed_input(
            &self.id,
            rules,
            self.value,
            self.default_value,
            self.handlers,
            window,
            cx,
        );
        let popup = FieldPopup::state(&self.id, window, cx);
        let calendar = window.use_keyed_state((self.id.clone(), "month"), cx, Month::new);
        let open = popup.read(cx).is_open() && !disabled;

        let (control, focus) = typed_control(
            &state,
            &self.props,
            InputOptions {
                role: Role::DateInput,
                name: self.props.text_input_name(),
                placeholder: "YYYY-MM-DD".into(),
                disabled,
            },
            window,
            cx,
        );
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let toggle = {
            let (state, popup, calendar) = (state.clone(), popup.clone(), calendar.clone());
            let focus = focus.clone();
            move |window: &mut Window, cx: &mut App| {
                if popup.read(cx).is_open() {
                    popup.update(cx, |popup, cx| popup.close(window, cx));
                    return;
                }
                state.update(cx, |state, cx| state.finish(window, cx));
                let date = parse(state.read(cx).value());
                let chosen = {
                    let (state, popup) = (state.clone(), popup.clone());
                    move |date: Date, window: &mut Window, cx: &mut App| {
                        popup.update(cx, |popup, cx| popup.close(window, cx));
                        state.update(cx, |state, cx| {
                            state.set(date.to_string().into(), window, cx);
                            state.commit(window, cx);
                        });
                    }
                };
                calendar.update(cx, |calendar, cx| {
                    calendar.show(date, (rules.min, rules.max), chosen, window, cx);
                });
                let calendar = calendar.focus_handle(cx);
                popup.update(cx, |popup, cx| popup.open(&calendar, &focus, window, cx));
            }
        };
        let button = input_action(
            InputAction {
                id: (self.id.clone(), "calendar").into(),
                label: format!("{}, {}", labels.calendar, self.props.plain_name()).into(),
                icon: icons::CALENDAR,
                pressed: None,
                disabled,
                size: self.props.size,
                icon_size: Some(metrics.icon_4),
            },
            toggle.clone(),
            window,
            cx,
        );
        let input = state.read(cx).input.clone();
        let ring = focus.is_focused(window);
        let control = control
            .gap(length(metrics.space_2))
            .px(length(metrics.space_3))
            .py(length(control_padding(self.props.size, &theme)))
            .when(!disabled, |this| this.cursor(CursorStyle::IBeam))
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .child(div().flex_1().min_w_0().child(input))
            .child(button);
        let control = focus_ring(control, ring, length(metrics.radius_md), &theme);
        let content = open.then(|| month(&calendar, labels, window, cx).into_any_element());
        let control = field_popup(
            &self.id,
            labels.calendar.into(),
            &popup,
            // As in a browser, Alt and the down arrow open the calendar.
            typed_keys(&state, disabled, control).capture_key_down({
                move |event: &KeyDownEvent, window, cx| {
                    let keystroke = &event.keystroke;
                    if keystroke.key == "down" && keystroke.modifiers.alt && !disabled && !open {
                        cx.stop_propagation();
                        toggle(window, cx);
                    }
                }
            }),
            content,
            window,
            cx,
        );
        self.props.field(Some(&focus)).child(control)
    }
}
