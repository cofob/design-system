use std::{rc::Rc, time::Duration};

use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    Button, ButtonVariant, Icon, Slider,
    components::{format::format_playback, text_flow::line},
    icons, scope,
    theme::{Theme, color, length},
};

type ActionHandler = Rc<dyn Fn(PlaybackAction, &mut Window, &mut App)>;

/// The state of the sound that an [`AudioPlayer`] shows. The application plays the sound.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Playback {
    pub playing: bool,
    pub position: Duration,
    /// None while the length is unknown.
    pub duration: Option<Duration>,
    /// From 0 to 1.
    pub volume: f32,
    pub muted: bool,
}

impl Default for Playback {
    fn default() -> Self {
        Self {
            playing: false,
            position: Duration::ZERO,
            duration: None,
            volume: 1.,
            muted: false,
        }
    }
}

/// What a person does with an [`AudioPlayer`].
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum PlaybackAction {
    Play,
    Pause,
    /// Go to this position.
    Seek(Duration),
    /// From 0 to 1. This also ends the mute.
    SetVolume(f32),
    SetMuted(bool),
}

/// The accessible names of an [`AudioPlayer`].
#[derive(Clone, Debug)]
pub struct AudioPlayerLabels {
    pub play: SharedString,
    pub pause: SharedString,
    pub timeline: SharedString,
    pub mute: SharedString,
    pub unmute: SharedString,
    pub volume: SharedString,
}

impl Default for AudioPlayerLabels {
    fn default() -> Self {
        Self {
            play: "Play audio".into(),
            pause: "Pause audio".into(),
            timeline: "Playback position".into(),
            mute: "Mute audio".into(),
            unmute: "Unmute audio".into(),
            volume: "Volume".into(),
        }
    }
}

/// The controls of a sound. The component plays nothing: it shows the [`Playback`] of the application and
/// reports each [`PlaybackAction`].
#[derive(IntoElement)]
pub struct AudioPlayer {
    id: ElementId,
    playback: Playback,
    waveform: Option<Rc<[f32]>>,
    disabled: bool,
    labels: AudioPlayerLabels,
    on_action: Option<ActionHandler>,
}

impl AudioPlayer {
    pub fn new(id: impl Into<ElementId>, playback: Playback) -> Self {
        Self {
            id: id.into(),
            playback,
            waveform: None,
            disabled: false,
            labels: AudioPlayerLabels::default(),
            on_action: None,
        }
    }

    /// Shows a voice message: the levels from 0 to 1 in place of the timeline, and no volume.
    pub fn waveform(mut self, levels: impl Into<Rc<[f32]>>) -> Self {
        self.waveform = Some(levels.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn labels(mut self, labels: AudioPlayerLabels) -> Self {
        self.labels = labels;
        self
    }

    pub fn on_action(
        mut self,
        handler: impl Fn(PlaybackAction, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_action = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for AudioPlayer {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let Playback {
            playing,
            position,
            duration,
            volume,
            muted,
        } = self.playback;
        let known = duration.unwrap_or_default();
        let position = if known.is_zero() {
            position
        } else {
            position.min(known)
        };
        let muted = muted || volume <= 0.;
        let labels = self.labels;
        let report: ActionHandler = {
            let on_action = self.on_action;
            Rc::new(move |action, window, cx| {
                if let Some(on_action) = &on_action {
                    on_action(action, window, cx);
                }
            })
        };
        let voice = self.waveform.is_some();
        let button = |name: &'static str, label: SharedString, icon: &str, action| {
            let report = report.clone();
            let mut button = Button::new((self.id.clone(), name), label)
                .start_icon(Icon::new(icon).size(metrics.icon_4))
                .disabled(disabled)
                .on_click(move |_, window, cx| report(action, window, cx));
            button.look.square = Some((metrics.control_height_sm, metrics.radius_md));
            button.look.text = Some(color(palette.text));
            button
        };
        let mut play = if playing {
            button("play", labels.pause, icons::PAUSE, PlaybackAction::Pause)
        } else {
            button("play", labels.play, icons::PLAY, PlaybackAction::Play)
        }
        .variant(if voice {
            ButtonVariant::Primary
        } else {
            ButtonVariant::Ghost
        });
        if voice {
            play.look.text = None;
            play.look.square = Some((metrics.control_height_sm, metrics.control_height_sm / 2.));
        }
        let (elapsed, length_text) = (format_playback(position), format_playback(known));
        let timeline = Slider::new((self.id.clone(), "timeline"), "")
            .media(
                format!("{}, {elapsed} of {length_text}", labels.timeline),
                self.waveform,
            )
            .max(known.as_secs_f64().max(0.01))
            .value(if known.is_zero() {
                0.
            } else {
                position.as_secs_f64()
            })
            .disabled(disabled)
            .on_value_change({
                let report = report.clone();
                move |value, window, cx| {
                    if !known.is_zero() {
                        let position = Duration::from_secs_f64(value.max(0.));
                        report(PlaybackAction::Seek(position), window, cx);
                    }
                }
            });
        let time = if !voice {
            format!("{elapsed} / {length_text}")
        } else if !playing && position.is_zero() {
            // A short recording shows its length until it plays.
            length_text
        } else {
            elapsed
        };
        let time = line(
            "time",
            div()
                .flex_none()
                .font_family(base::Theme::global(cx).tokens.typography.mono.clone())
                .text_size(theme.font_size(metrics.font_xs, window))
                .text_color(color(palette.text_muted)),
            time.into(),
        );
        let row = || {
            div()
                .flex()
                .items_center()
                .w_full()
                .gap(length(metrics.space_2))
        };
        let fill = |slider: Slider| div().flex_1().min_w_0().child(slider);
        let volume = (!voice).then(|| {
            let shown = if muted { 0. } else { volume.clamp(0., 1.) };
            let (icon, label) = if muted {
                (icons::VOLUME_OFF, labels.unmute)
            } else {
                (icons::VOLUME, labels.mute)
            };
            let mute = button("mute", label, icon, PlaybackAction::SetMuted(!muted))
                .variant(ButtonVariant::Ghost);
            let slider = Slider::new((self.id.clone(), "volume"), "")
                .media(
                    format!("{}, {}%", labels.volume, (shown * 100.).round()),
                    None,
                )
                .max(1.)
                .value(f64::from(shown))
                .disabled(disabled)
                .on_value_change({
                    let report = report.clone();
                    move |value, window, cx| {
                        report(PlaybackAction::SetVolume(value as f32), window, cx);
                    }
                });
            (mute, slider)
        });
        div()
            .id(self.id.clone())
            .role(Role::Group)
            .w_full()
            .min_w_0()
            .map(|this| match volume {
                None => this.child(row().child(play).child(fill(timeline)).child(time)),
                Some((mute, volume)) => this
                    .flex()
                    .flex_col()
                    .gap(length(metrics.space_2))
                    .p(length(metrics.space_2))
                    .border_1()
                    .border_color(color(palette.border))
                    .rounded(length(metrics.radius_lg))
                    .bg(color(palette.surface_muted))
                    .child(row().child(play).child(fill(timeline)))
                    .child(row().child(mute).child(fill(volume)).child(time)),
            })
    }
}
