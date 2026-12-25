use std::rc::Rc;

use gpui::{
    AnyElement, App, Context, CursorStyle, ElementId, Entity, FocusHandle, Hsla,
    InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, RenderOnce, Rgba, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, canvas, div, hsla,
    prelude::FluentBuilder as _, px,
};
use gpui_kit::base;

use crate::{
    Slider,
    components::{
        field::{FieldProps, control_padding, field_props},
        field_popup::{FieldPopup, field_popup},
        typed_input::{
            Handlers, InputOptions, Rules, TypedInput, typed_control, typed_input, typed_keys,
        },
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    theme::{ROOT_FONT_SIZE, Theme, color, length},
};

/// The texts of the color picker of a [`ColorField`].
#[derive(Clone, Copy)]
pub struct ColorFieldLabels {
    pub picker: &'static str,
    pub hue: &'static str,
    pub saturation: &'static str,
    pub lightness: &'static str,
}

impl Default for ColorFieldLabels {
    fn default() -> Self {
        Self {
            picker: "Color picker",
            hue: "Hue",
            saturation: "Saturation",
            lightness: "Lightness",
        }
    }
}

/// A color that a person types as a hexadecimal text or selects in a picker. A color is a string such as `#0ea5e9`,
/// and an empty string is an empty field.
#[derive(IntoElement)]
pub struct ColorField {
    id: ElementId,
    props: FieldProps,
    value: Option<SharedString>,
    default_value: SharedString,
    labels: ColorFieldLabels,
    handlers: Handlers<SharedString>,
    focus_target: Option<FocusHandle>,
}

focus_target!(ColorField);

field_props!(ColorField);

impl ColorField {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            props: FieldProps::default(),
            value: None,
            default_value: SharedString::default(),
            labels: ColorFieldLabels::default(),
            handlers: Handlers::default(),
            focus_target: None,
        }
    }

    /// Sets the color from outside. Update it in [`ColorField::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first color, when the field keeps it.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = value.into();
        self
    }

    pub fn labels(mut self, labels: ColorFieldLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Receives each color of the picker, and each finished text.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.change = Some(Rc::new(handler));
        self
    }

    /// Receives the color when a change is finished.
    pub fn on_value_commit(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.handlers.commit = Some(Rc::new(handler));
        self
    }
}

#[derive(Clone, Copy)]
struct Colors;

impl Rules for Colors {
    type Value = SharedString;

    fn text(&self, value: &SharedString) -> String {
        value.to_string()
    }

    fn read(&self, _: &str) -> Option<SharedString> {
        None
    }

    fn finish(&self, text: &str) -> Option<SharedString> {
        if text.trim().is_empty() {
            return Some(SharedString::default());
        }
        normalize(text).map(Into::into)
    }
}

/// Writes `#rgb` and `#rrggbb`, with or without `#`, as `#rrggbb` in lower case.
fn normalize(text: &str) -> Option<String> {
    let text = text.trim();
    let digits = text.strip_prefix('#').unwrap_or(text).to_lowercase();
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    match digits.len() {
        3 => Some(
            digits
                .chars()
                .fold("#".into(), |text, digit| format!("{text}{digit}{digit}")),
        ),
        6 => Some(format!("#{digits}")),
        _ => None,
    }
}

fn read_color(value: &str) -> Option<Hsla> {
    let color = u32::from_str_radix(value.strip_prefix('#')?, 16).ok()?;
    Some(gpui::rgb(color).into())
}

fn write_color(color: Hsla) -> SharedString {
    let color = Rgba::from(color);
    let byte = |part: f32| (part.clamp(0., 1.) * 255.).round() as u8;
    format!(
        "#{:02x}{:02x}{:02x}",
        byte(color.r),
        byte(color.g),
        byte(color.b)
    )
    .into()
}

/// Hue in degrees, saturation and lightness in percent. A gray color keeps its hue here.
#[derive(Clone, Copy, PartialEq)]
struct Parts([f64; 3]);

impl Parts {
    fn new(color: Hsla) -> Self {
        let part = |value: f32, max: f64| (f64::from(value) * max).round();
        Self([
            part(color.h, 360.),
            part(color.s, 100.),
            part(color.l, 100.),
        ])
    }

    fn color(self) -> Hsla {
        let [hue, saturation, lightness] = self.0.map(|part| part as f32);
        hsla(hue / 360., saturation / 100., lightness / 100., 1.)
    }

    /// The colors along the slider of a part.
    fn track(self, part: usize) -> Vec<Hsla> {
        let steps: &[f64] = match part {
            0 => &[0., 60., 120., 180., 240., 300., 360.],
            1 => &[0., 100.],
            _ => &[0., 50., 100.],
        };
        steps
            .iter()
            .map(|step| {
                let mut parts = if part == 0 {
                    Self([0., 100., 50.])
                } else {
                    self
                };
                parts.0[part] = *step;
                parts.color()
            })
            .collect()
    }
}

struct Picker {
    parts: Parts,
    hue: FocusHandle,
}

impl RenderOnce for ColorField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let disabled = self.props.is_disabled();
        let labels = self.labels;
        let state = typed_input(
            &self.id,
            Colors,
            self.value,
            self.default_value,
            self.handlers,
            window,
            cx,
        );
        let value = state.read(cx).value().clone();
        let popup = FieldPopup::state(&self.id, window, cx);
        let picker = window.use_keyed_state((self.id.clone(), "picker"), cx, |_, cx| Picker {
            parts: Parts([0., 0., 0.]),
            hue: cx.focus_handle().tab_stop(true),
        });
        let open = popup.read(cx).is_open() && !disabled;

        let (control, focus) = typed_control(
            &state,
            &self.props,
            InputOptions {
                role: Role::TextInput,
                name: self.props.text_input_name(),
                placeholder: SharedString::default(),
                disabled,
            },
            window,
            cx,
        );
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let height = theme.control_height(self.props.size).0 * ROOT_FONT_SIZE;
        let swatch = swatch(
            Swatch {
                id: (self.id.clone(), "swatch").into(),
                label: format!("{}, {}", labels.picker, self.props.plain_name()).into(),
                color: read_color(&value),
                height,
                open,
                disabled,
            },
            {
                let (state, popup, picker) = (state.clone(), popup.clone(), picker.clone());
                move |trigger, window, cx| {
                    if popup.read(cx).is_open() {
                        popup.update(cx, |popup, cx| popup.close(window, cx));
                        return;
                    }
                    state.update(cx, |state, cx| state.finish(window, cx));
                    let color = read_color(state.read(cx).value());
                    let hue = picker.update(cx, |picker: &mut Picker, _| {
                        picker.parts = Parts::new(color.unwrap_or_default());
                        picker.hue.clone()
                    });
                    popup.update(cx, |popup, cx| popup.open(&hue, trigger, window, cx));
                }
            },
            &theme,
            window,
            cx,
        );
        let input = state.read(cx).input.clone();
        let ring = focus.is_focused(window);
        let control = control
            .gap(length(metrics.space_1))
            .pr(length(metrics.space_3))
            .child(swatch)
            .child(
                div()
                    .flex_1()
                    .min_w_0()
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
                    .child(input),
            );
        let control = focus_ring(control, ring, length(metrics.radius_md), &theme);
        let content = open.then(|| sliders(&state, &picker, labels, &theme, cx));
        let control = field_popup(
            &self.id,
            labels.picker.into(),
            &popup,
            typed_keys(&state, disabled, control),
            content,
            window,
            cx,
        );
        self.props.field(Some(&focus)).child(control)
    }
}

fn sliders(
    state: &Entity<TypedInput<Colors>>,
    picker: &Entity<Picker>,
    labels: ColorFieldLabels,
    theme: &Theme,
    cx: &App,
) -> AnyElement {
    let Picker { parts, hue } = picker.read(cx);
    let slider = |index: usize, id: &'static str, label: &'static str, max: f64| {
        let (change, commit, picker) = (state.clone(), state.clone(), picker.clone());
        Slider::new(id, label)
            .max(max)
            .value(parts.0[index])
            .colors(parts.track(index))
            .on_value_change(move |value, window, cx| {
                let color = picker.update(cx, |picker, cx: &mut Context<Picker>| {
                    picker.parts.0[index] = value;
                    cx.notify();
                    picker.parts.color()
                });
                change.update(cx, |state, cx| state.set(write_color(color), window, cx));
            })
            .on_value_commit(move |_, window, cx| {
                commit.update(cx, |state, cx| state.commit(window, cx));
            })
    };
    div()
        .flex()
        .flex_col()
        .w(length(240. * theme.metrics.density_scale))
        .gap(length(theme.metrics.space_3))
        .child(slider(0, "hue", labels.hue, 360.).own_focus(hue))
        .child(slider(1, "saturation", labels.saturation, 100.))
        .child(slider(2, "lightness", labels.lightness, 100.))
        .into_any_element()
}

struct Swatch {
    id: ElementId,
    label: SharedString,
    color: Option<Hsla>,
    height: f32,
    open: bool,
    disabled: bool,
}

fn swatch(
    swatch: Swatch,
    on_click: impl Fn(&FocusHandle, &mut Window, &mut App) + 'static,
    theme: &Theme,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let focus = window
        .use_keyed_state((swatch.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let ring = focus_visible(&focus, window);
    let line = color(palette.danger);
    let sample = div()
        .size_full()
        .border_1()
        .border_color(color(palette.border_strong))
        .rounded(length(metrics.radius_sm))
        .overflow_hidden()
        .map(|this| match swatch.color {
            Some(color) => this.bg(color),
            None => this.child(
                // An empty field has a line and no color.
                canvas(
                    |_, _, _| {},
                    move |bounds, (), window, _| {
                        let mut path = gpui::PathBuilder::stroke(px(1.5));
                        path.move_to(bounds.origin);
                        path.line_to(bounds.bottom_right());
                        if let Ok(path) = path.build() {
                            window.paint_path(path, line);
                        }
                    },
                )
                .size_full(),
            ),
        });
    let button = base::Button::new(swatch.id)
        .track_focus(&focus)
        .accessibility_label(swatch.label)
        .aria_expanded(swatch.open)
        .disabled(swatch.disabled)
        .flex_none()
        .w(length((swatch.height - 2.).max(24.)))
        .h(length(swatch.height - 2.))
        .p(length(metrics.space_1))
        .cursor(if swatch.disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .on_click(move |_, window, cx| on_click(&focus, window, cx))
        .child(sample);
    focus_ring(button, ring, length(metrics.radius_sm), theme).into_any_element()
}

#[cfg(test)]
mod tests {
    use super::{Parts, normalize, read_color, write_color};

    #[test]
    fn texts_become_colors() {
        assert_eq!(normalize(" #0EA5E9 ").as_deref(), Some("#0ea5e9"));
        assert_eq!(normalize("f0a").as_deref(), Some("#ff00aa"));
        assert_eq!(normalize("#12345"), None);
        assert_eq!(normalize("blue"), None);
        assert_eq!(write_color(read_color("#0ea5e9").unwrap()), "#0ea5e9");
        assert_eq!(write_color(Parts([120., 100., 50.]).color()), "#00ff00");
    }
}
