use std::rc::Rc;

use gpui::{
    App, CursorStyle, ElementId, FocusHandle, InteractiveElement as _, IntoElement, MouseButton,
    ParentElement as _, RenderOnce, Role, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::{
        field::{FieldProps, control_padding, field_props},
        typed_input::{Handlers, InputOptions, Rules, typed_control, typed_input, typed_keys},
    },
    focus_ring::focus_ring,
    focus_target::{focus_target, forward_focus},
    icon::Icon,
    icons,
    number::NumberRules,
    theme::{Theme, color, length},
};

const DAY: u32 = 24 * 60 * 60;

/// A time that a person types, or changes with the arrow keys. A time is a 24-hour string such as `09:30`, and an
/// empty string is an empty field.
#[derive(IntoElement)]
pub struct TimeField {
    id: ElementId,
    props: FieldProps,
    value: Option<SharedString>,
    default_value: SharedString,
    min: SharedString,
    max: SharedString,
    step: u32,
    handlers: Handlers<SharedString>,
    focus_target: Option<FocusHandle>,
}

focus_target!(TimeField);

field_props!(TimeField);

impl TimeField {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            props: FieldProps::default(),
            value: None,
            default_value: SharedString::default(),
            min: SharedString::default(),
            max: SharedString::default(),
            step: 60,
            handlers: Handlers::default(),
            focus_target: None,
        }
    }

    /// Sets the time from outside. Update it in [`TimeField::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first time, when the field keeps it.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = value.into();
        self
    }

    /// The first possible time.
    pub fn min(mut self, min: impl Into<SharedString>) -> Self {
        self.min = min.into();
        self
    }

    /// The last possible time.
    pub fn max(mut self, max: impl Into<SharedString>) -> Self {
        self.max = max.into();
        self
    }

    /// The seconds between two possible times. The default is 60. Below 60, the field also shows seconds.
    pub fn step(mut self, seconds: u32) -> Self {
        self.step = seconds.max(1);
        self
    }

    /// Receives each complete time.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.change = Some(Rc::new(handler));
        self
    }
}

/// Times as seconds of the day.
#[derive(Clone, Copy)]
struct Times(NumberRules);

impl Times {
    fn new(min: &str, max: &str, step: u32) -> Self {
        Self(NumberRules {
            min: Some(parse(min).unwrap_or(0).into()),
            max: Some(parse(max).unwrap_or(DAY - 1).into()),
            step: Some(step.into()),
            ..Default::default()
        })
    }

    fn write(&self, seconds: f64) -> SharedString {
        let seconds = seconds as u32;
        let (hour, minute) = (seconds / 3600, seconds / 60 % 60);
        if self.0.step.is_some_and(|step| step < 60.) {
            format!("{hour:02}:{minute:02}:{:02}", seconds % 60).into()
        } else {
            format!("{hour:02}:{minute:02}").into()
        }
    }

    /// The nearest possible time.
    fn nearest(&self, seconds: u32) -> f64 {
        let (min, step) = (self.0.min.unwrap_or(0.), self.0.step.unwrap_or(1.));
        let steps = ((f64::from(seconds) - min) / step).round();
        self.0.settle(min + steps * step)
    }
}

/// Reads `09:30`, `9:30`, `0930`, `9`, and `09:30:15`.
fn parse(text: &str) -> Option<u32> {
    let text = text.trim();
    let digits = text.bytes().all(|byte| byte.is_ascii_digit());
    let parts: Vec<&str> = match text.len() {
        3 | 4 if digits => {
            let (hour, minute) = text.split_at(text.len() - 2);
            vec![hour, minute]
        }
        _ => text.split([':', '.']).collect(),
    };
    let mut limits = [24, 60, 60].into_iter();
    let mut seconds = 0;
    for part in &parts {
        let number: u32 = part.parse().ok()?;
        if number >= limits.next()? {
            return None;
        }
        seconds = seconds * 60 + number;
    }
    Some(seconds * 60_u32.pow(limits.len() as u32))
}

impl Rules for Times {
    type Value = SharedString;

    fn text(&self, value: &SharedString) -> String {
        value.to_string()
    }

    fn read(&self, text: &str) -> Option<SharedString> {
        let text = text.trim();
        if text.is_empty() {
            return Some(SharedString::default());
        }
        let time = parse(text)?;
        let written = self.write(time.into());
        // A shorter text can still become another time.
        (self.nearest(time) == f64::from(time) && *written == *text).then_some(written)
    }

    fn finish(&self, text: &str) -> Option<SharedString> {
        if text.trim().is_empty() {
            return Some(SharedString::default());
        }
        parse(text).map(|time| self.write(self.nearest(time)))
    }

    fn step(&self, value: &SharedString, steps: f64) -> Option<SharedString> {
        let next = match parse(value) {
            Some(time) => self.0.step(Some(time.into()), steps),
            None => self.0.min.unwrap_or(0.),
        };
        Some(self.write(next))
    }
}

impl RenderOnce for TimeField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let disabled = self.props.is_disabled();
        let state = typed_input(
            &self.id,
            Times::new(&self.min, &self.max, self.step),
            self.value,
            self.default_value,
            self.handlers,
            window,
            cx,
        );
        let seconds = self.step < 60;
        let (control, focus) = typed_control(
            &state,
            &self.props,
            InputOptions {
                role: Role::TimeInput,
                name: self.props.text_input_name(),
                placeholder: if seconds { "HH:MM:SS" } else { "HH:MM" }.into(),
                disabled,
            },
            window,
            cx,
        );
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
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
            .child(
                div()
                    .flex_none()
                    .text_color(color(theme.palette.text_muted))
                    .child(Icon::new(icons::CLOCK).size(metrics.icon_4)),
            );
        let control = focus_ring(control, ring, length(metrics.radius_md), &theme);
        self.props
            .field(Some(&focus))
            .child(typed_keys(&state, disabled, control))
    }
}

#[cfg(test)]
mod tests {
    use super::{Rules as _, Times, parse};

    #[test]
    fn texts_become_times() {
        assert_eq!(parse("9:30"), Some(9 * 3600 + 30 * 60));
        assert_eq!(parse("0930"), parse("9:30"));
        assert_eq!(parse("9"), Some(9 * 3600));
        assert_eq!(parse("09:30:15"), Some(9 * 3600 + 30 * 60 + 15));
        assert_eq!(parse("24:00"), None);
        assert_eq!(parse("9:60"), None);
        assert_eq!(parse("soon"), None);
    }

    #[test]
    fn times_keep_the_step_and_the_limits() {
        let times = Times::new("09:00", "17:00", 900);
        assert_eq!(times.finish("9:07").unwrap(), "09:00");
        assert_eq!(times.finish("9:08").unwrap(), "09:15");
        assert_eq!(times.finish("23").unwrap(), "17:00");
        assert_eq!(times.step(&"17:00".into(), 1.).unwrap(), "17:00");
        assert_eq!(times.step(&"".into(), 1.).unwrap(), "09:00");
        assert_eq!(times.read("09:07"), None);
    }
}
