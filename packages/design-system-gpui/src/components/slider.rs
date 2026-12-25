use std::rc::Rc;

use gpui::{
    AnyElement, App, AppContext as _, Context, CursorStyle, ElementId, Entity, FocusHandle, Hsla,
    IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _, Subscription, Window,
    div, linear_color_stop, linear_gradient, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base::{
    self,
    slider::{SliderEvent, SliderIndicator, SliderState, SliderThumb, SliderTrack},
};

use crate::{
    components::{
        field::{FieldMessage, FieldPlace, field_label},
        waveform::waveform,
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    number::NumberRules,
    scope,
    theme::{Theme, color, length, mix, shadow, tabular_numbers},
    tokens::{SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

type NumberHandler = Rc<dyn Fn(f64, &mut Window, &mut App)>;

/// Where the label and the value of a [`Slider`] are.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SliderLayout {
    /// Above the track.
    #[default]
    Stacked,
    /// In one line with the track.
    Inline,
}

/// Selects a number from a range by position. Use a [`crate::NumberField`] for an exact number.
#[derive(IntoElement)]
pub struct Slider {
    id: ElementId,
    label: SharedString,
    layout: SliderLayout,
    value: Option<f64>,
    default_value: f64,
    min: f64,
    max: f64,
    step: f64,
    hint: Option<SharedString>,
    show_value: bool,
    format_value: Option<fn(f64) -> String>,
    disabled: bool,
    on_value_change: Option<NumberHandler>,
    on_value_commit: Option<NumberHandler>,
    focus: Option<FocusHandle>,
    colors: Vec<Hsla>,
    media: Option<Media>,
    focus_target: Option<FocusHandle>,
}

/// A slider of a player: a thin line, or the levels of the sound. It has no label and no steps.
struct Media {
    name: SharedString,
    levels: Option<Rc<[f32]>>,
}

focus_target!(Slider);

impl Slider {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            layout: SliderLayout::default(),
            value: None,
            default_value: 0.,
            min: 0.,
            max: 100.,
            step: 1.,
            hint: None,
            show_value: true,
            format_value: None,
            disabled: false,
            on_value_change: None,
            on_value_commit: None,
            focus: None,
            colors: Vec::new(),
            media: None,
            focus_target: None,
        }
    }

    pub fn layout(mut self, layout: SliderLayout) -> Self {
        self.layout = layout;
        self
    }

    /// Sets the value from outside. Update it in [`Slider::on_value_change`].
    pub fn value(mut self, value: f64) -> Self {
        self.value = Some(value);
        self
    }

    /// The first value, when the slider keeps it.
    pub fn default_value(mut self, value: f64) -> Self {
        self.default_value = value;
        self
    }

    pub fn min(mut self, min: f64) -> Self {
        self.min = min;
        self
    }

    pub fn max(mut self, max: f64) -> Self {
        self.max = max;
        self
    }

    pub fn step(mut self, step: f64) -> Self {
        self.step = step;
        self
    }

    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    /// Shows the value next to the label. The default is `true`.
    pub fn show_value(mut self, show_value: bool) -> Self {
        self.show_value = show_value;
        self
    }

    /// The text of the value, such as "80%".
    pub fn format_value(mut self, format: fn(f64) -> String) -> Self {
        self.format_value = Some(format);
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Receives each new value, also while the person drags the thumb.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(f64, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    /// Receives the value when a change is finished.
    pub fn on_value_commit(
        mut self,
        handler: impl Fn(f64, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_commit = Some(Rc::new(handler));
        self
    }

    /// The control uses this handle in place of an own one.
    pub(crate) fn own_focus(mut self, focus: &FocusHandle) -> Self {
        self.focus = Some(focus.clone());
        self
    }

    /// Colors along the track, in place of the filled part.
    pub(crate) fn colors(mut self, colors: Vec<Hsla>) -> Self {
        self.colors = colors;
        self
    }

    /// Shows only the track of a player. The name has the text of the value.
    pub(crate) fn media(
        mut self,
        name: impl Into<SharedString>,
        levels: Option<Rc<[f32]>>,
    ) -> Self {
        self.media = Some(Media {
            name: name.into(),
            levels,
        });
        self
    }
}

struct SliderValue {
    slider: Entity<SliderState>,
    focus: FocusHandle,
    rules: NumberRules,
    value: f64,
    before: Option<f64>,
    on_change: Option<NumberHandler>,
    on_commit: Option<NumberHandler>,
    _events: Subscription,
}

impl SliderValue {
    fn new(value: f64, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let slider = cx.new(|_| SliderState::new());
        let events = cx.subscribe_in(&slider, window, |state, _, event, window, cx| {
            match event {
                SliderEvent::Change(value) => state.change(value.end(), window, cx),
                SliderEvent::Release(_) => {
                    if let Some(before) = state.before.take()
                        && before != state.value
                        && let Some(commit) = state.on_commit.clone()
                    {
                        commit(state.value, window, cx);
                    }
                }
            }
            cx.notify();
        });
        Self {
            slider,
            focus: cx.focus_handle().tab_stop(true),
            rules: NumberRules::default(),
            value,
            before: None,
            on_change: None,
            on_commit: None,
            _events: events,
        }
    }

    fn change(&mut self, value: f32, window: &mut Window, cx: &mut Context<Self>) {
        // The slider of gpui-base has less precision. One step from the nearest lower number is the exact value.
        let min = self.rules.min.unwrap_or(0.);
        let steps = self
            .rules
            .step
            .map(|step| ((f64::from(value) - min) / step).round());
        let value = match steps {
            None => f64::from(value),
            Some(steps) if steps < 1. => min,
            Some(steps) => self.rules.step(Some(min), steps),
        };
        if value == self.value {
            return;
        }
        self.before.get_or_insert(self.value);
        self.value = value;
        if let Some(change) = self.on_change.clone() {
            change(value, window, cx);
        }
    }

    /// Gives the range and the value to the slider of gpui-base.
    fn sync(&mut self, rules: NumberRules, window: &mut Window, cx: &mut App) {
        self.rules = rules;
        let [min, max, step] =
            [rules.min, rules.max, rules.step].map(|value| value.unwrap_or(0.) as f32);
        let value = self.value as f32;
        self.slider.update(cx, |slider, cx| {
            if slider.min_value() != min {
                slider.set_min(min, window, cx);
            }
            if slider.max_value() != max {
                slider.set_max(max, window, cx);
            }
            if slider.step_value() != step {
                slider.set_step(step, window, cx);
            }
            if slider.value().end() != value {
                slider.set_value(value, window, cx);
            }
        });
    }
}

impl RenderOnce for Slider {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let rules = NumberRules {
            min: Some(self.min),
            max: Some(self.max),
            step: self.media.is_none().then_some(self.step),
            ..Default::default()
        };
        let state = window.use_keyed_state((self.id.clone(), "slider"), cx, |window, cx| {
            SliderValue::new(rules.settle(self.default_value), window, cx)
        });
        state.update(cx, |state, cx| {
            state.on_change = self.on_value_change;
            state.on_commit = self.on_value_commit;
            state.value = rules.settle(self.value.unwrap_or(state.value));
            state.sync(rules, window, cx);
        });
        let (slider, value) = (state.read(cx).slider.clone(), state.read(cx).value);
        let focus = self.focus.unwrap_or_else(|| state.read(cx).focus.clone());
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let shown = SharedString::from(match self.format_value {
            Some(format) => format(value),
            None => value.to_string(),
        });

        let track = match &self.media {
            Some(media) => media_track(
                &slider,
                media.levels.clone(),
                &focus,
                disabled,
                &theme,
                window,
                cx,
            ),
            None => track(&slider, self.colors, &focus, disabled, &theme, window, cx),
        };
        let control = base::Slider::new(&slider)
            .disabled(disabled)
            // The slider of gpui-base gives screen readers only the number, so the name has the text.
            .accessibility_label(match (&self.media, self.format_value) {
                (Some(media), _) => media.name.clone(),
                (None, Some(_)) => format!("{}, {shown}", self.label).into(),
                (None, None) => self.label.clone(),
            })
            .when(!disabled, |this| this.track_focus(&focus))
            .w_full()
            .child(track);
        if self.media.is_some() {
            return control.into_any_element();
        }

        let place = scope::values().field;
        let inline = self.layout == SliderLayout::Inline || matches!(place, FieldPlace::Side(_));
        let label = (place != FieldPlace::NoLabel).then(|| field_label(self.label, false, &theme));
        // The width of a digit is about 0.6 of the font size.
        let digit = metrics.font_md.large * 0.6;
        let value = self.show_value.then(|| {
            div()
                .flex()
                .flex_none()
                .justify_end()
                .min_w(length(digit * if inline { 4. } else { 2. }))
                .font_features(tabular_numbers())
                .text_color(color(palette.text_muted))
                .child(shown)
        });
        let hint = FieldMessage::new(&self.id, None, self.hint, &theme);
        div()
            .flex()
            .flex_col()
            .map(|this| match place {
                FieldPlace::Row => this.flex_1().min_w_0(),
                _ => this.w_full(),
            })
            .gap(length(metrics.space_2))
            .text_size(length(metrics.font_md.large))
            .line_height(relative(metrics.line_height_normal))
            .map(|this| {
                if inline {
                    let label = div().flex_none().children(label);
                    this.child(
                        div()
                            .flex()
                            .items_center()
                            .gap(length(metrics.space_3))
                            .child(match place {
                                FieldPlace::Side(width) => label.w(length(width)),
                                _ => label.max_w(relative(0.4)),
                            })
                            .child(div().flex_1().min_w_0().child(control))
                            .children(value),
                    )
                } else {
                    this.child(
                        div()
                            .flex()
                            .justify_between()
                            .gap(length(metrics.space_3))
                            .children(label)
                            .children(value),
                    )
                    .child(control)
                }
            })
            .children(hint.map(|hint| div().pl(length(place.indent(&theme))).child(hint)))
            .into_any_element()
    }
}

fn track(
    slider: &Entity<SliderState>,
    colors: Vec<Hsla>,
    focus: &FocusHandle,
    disabled: bool,
    theme: &Theme,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let palette = theme.palette;
    let scale = theme.metrics.density_scale;
    let (thumb, line_height) = (16. * scale, 8. * scale);
    // The target of the pointer has the same height at every density.
    let height = 24.;
    let line_top = (height - line_height) / 2.;
    let part = slider.read(cx).percentage().end;
    let opacity = if disabled { 0.5 } else { 1. };
    let accent = color(if disabled {
        palette.border_strong
    } else {
        palette.accent
    })
    .opacity(opacity);
    let colored = !colors.is_empty();
    let line = div()
        .absolute()
        .top(length(line_top))
        .left_0()
        .w_full()
        .h(length(line_height))
        .overflow_hidden()
        .rounded_full()
        .border_1()
        .border_color(color(palette.border_strong).opacity(opacity))
        .bg(color(palette.surface_muted).opacity(opacity))
        .when(colored, |this| {
            this.flex().children(colors.windows(2).map(|colors| {
                div().flex_1().h_full().bg(linear_gradient(
                    90.,
                    linear_color_stop(colors[0], 0.),
                    linear_color_stop(colors[1], 1.),
                ))
            }))
        });
    let filled = (!colored).then(|| {
        div()
            .absolute()
            .top(length(line_top))
            .left(length(-thumb / 2.))
            .h(length(line_height))
            .pr(length(thumb / 2.))
            .w(relative(part))
            .min_w(length(thumb / 2.))
            .rounded_full()
            .bg(accent)
    });
    let ring = focus_visible(focus, window);
    let dot = div()
        .size(length(thumb))
        .rounded_full()
        .bg(accent)
        .when(colored, |this| {
            this.border_2().border_color(color(palette.surface_raised))
        });
    SliderTrack::new(slider)
        .disabled(disabled)
        .relative()
        .w_full()
        .h(length(height))
        .cursor(if disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .child(line)
        .child(
            // The center of the thumb moves along this part.
            SliderIndicator::new(slider)
                .absolute()
                .top_0()
                .h_full()
                .left(length(thumb / 2.))
                .right(length(thumb / 2.))
                .children(filled)
                .child(
                    SliderThumb::new(slider)
                        .disabled(disabled)
                        .absolute()
                        .top(length((height - thumb) / 2.))
                        .left(relative(part))
                        .ml(length(-thumb / 2.))
                        .child(focus_ring(dot, ring, length(thumb / 2.), theme)),
                ),
        )
        .into_any_element()
}

/// The track of a player.
fn media_track(
    slider: &Entity<SliderState>,
    levels: Option<Rc<[f32]>>,
    focus: &FocusHandle,
    disabled: bool,
    theme: &Theme,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let part = slider.read(cx).percentage().end;
    let ring = focus_visible(focus, window);
    // The parts are on top of each other, so a disabled slider has mixed colors and no opacity.
    let shown = |value| {
        let value = color(value);
        if disabled {
            mix(value, color(palette.surface_muted), 0.5)
        } else {
            value
        }
    };
    let (accent, rest) = (shown(palette.accent), shown(palette.border_strong));
    let track = SliderTrack::new(slider)
        .disabled(disabled)
        .relative()
        .w_full()
        .cursor(if disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        });
    if let Some(levels) = levels {
        let drawing = div()
            .size_full()
            .child(waveform(levels, Some(part), accent, rest));
        return track
            .h(length(28. * metrics.density_scale))
            .child(SliderIndicator::new(slider).size_full().child(focus_ring(
                drawing,
                ring,
                length(metrics.radius_sm),
                theme,
            )))
            .into_any_element();
    }
    let (height, line, thumb) = (24., metrics.icon_4 - 10., metrics.icon_4);
    let place = (height - line) / 2.;
    let bar = |fill: Hsla| {
        div()
            .absolute()
            .top(length(place))
            .h(length(line))
            .rounded_full()
            .bg(fill)
    };
    let dot = div()
        .size(length(thumb))
        .rounded_full()
        .bg(accent)
        .border_2()
        .border_color(color(palette.surface_raised))
        .shadow(shadow(if theme.dark {
            SHADOW_XS_DARK
        } else {
            SHADOW_XS_LIGHT
        }));
    track
        .h(length(height))
        .child(bar(rest).left_0().w_full())
        .child(
            // The center of the thumb moves along this part.
            SliderIndicator::new(slider)
                .absolute()
                .top_0()
                .h_full()
                .left(length(thumb / 2.))
                .right(length(thumb / 2.))
                .child(
                    bar(accent)
                        .left(length(-thumb / 2.))
                        .pr(length(thumb / 2.))
                        .w(relative(part))
                        .min_w(length(thumb / 2.)),
                )
                .child(
                    SliderThumb::new(slider)
                        .disabled(disabled)
                        .absolute()
                        .top(length((height - thumb) / 2.))
                        .left(relative(part))
                        .ml(length(-thumb / 2.))
                        .child(focus_ring(dot, ring, length(thumb / 2.), theme)),
                ),
        )
        .into_any_element()
}
