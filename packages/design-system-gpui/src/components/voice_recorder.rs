use std::{rc::Rc, time::Duration};

use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window,
    accesskit::Live, div, prelude::FluentBuilder as _, relative,
};

use crate::{
    Button, ButtonVariant, Icon, IconButton,
    components::{format::format_playback, modal::keyed_focus, waveform::BARS},
    icons,
    theme::{Size, Theme, color, length, tabular_numbers},
};

type Handler = Rc<dyn Fn(&mut Window, &mut App)>;

/// What a [`VoiceRecorder`] shows. The application records the sound.
#[derive(Clone, Debug, Default, PartialEq)]
pub enum VoiceRecorderState {
    /// The system asks the person for the microphone, or the microphone starts.
    #[default]
    Waiting,
    Recording {
        time: Duration,
        /// The levels from 0 to 1, the last one is now. About ten in a second look like speech.
        levels: Rc<[f32]>,
    },
    /// There is no microphone, or the person did not allow it.
    Unavailable,
}

/// The texts of a [`VoiceRecorder`].
#[derive(Clone, Debug)]
pub struct VoiceRecorderLabels {
    pub recorder: SharedString,
    pub waiting: SharedString,
    pub cancel: SharedString,
    pub send: SharedString,
    pub unavailable: SharedString,
}

impl Default for VoiceRecorderLabels {
    fn default() -> Self {
        Self {
            recorder: "Voice message".into(),
            waiting: "Waiting for the microphone".into(),
            cancel: "Cancel".into(),
            send: "Send".into(),
            unavailable: "The microphone is not available.".into(),
        }
    }
}

/// The controls of a recording. The component does not use the microphone: it shows the
/// [`VoiceRecorderState`] of the application.
#[derive(IntoElement)]
pub struct VoiceRecorder {
    id: ElementId,
    state: VoiceRecorderState,
    labels: VoiceRecorderLabels,
    on_send: Option<Handler>,
    on_cancel: Option<Handler>,
}

impl VoiceRecorder {
    pub fn new(id: impl Into<ElementId>, state: VoiceRecorderState) -> Self {
        Self {
            id: id.into(),
            state,
            labels: VoiceRecorderLabels::default(),
            on_send: None,
            on_cancel: None,
        }
    }

    pub fn labels(mut self, labels: VoiceRecorderLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Runs after a press on the send button. Stop the recording here.
    pub fn on_send(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_send = Some(Rc::new(handler));
        self
    }

    /// Runs after Escape or a press on the cancel button. Remove the recorder here.
    pub fn on_cancel(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_cancel = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for VoiceRecorder {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let recording = matches!(self.state, VoiceRecorderState::Recording { .. });
        // The button that opened the recorder is often gone.
        let focus = keyed_focus(&self.id, "cancel-focus", window, cx).tab_stop(true);
        let focused = window.use_keyed_state((self.id.clone(), "focused"), cx, |_, _| false);
        if !focused.read(cx) {
            focused.update(cx, |focused, _| *focused = true);
            focus.focus(window, cx);
        }
        let run = |handler: Option<Handler>| {
            move |window: &mut Window, cx: &mut App| {
                if let Some(handler) = &handler {
                    handler(window, cx);
                }
            }
        };
        let (cancel, send) = (run(self.on_cancel), run(self.on_send));
        let mut cancel_button = Button::new((self.id.clone(), "cancel"), self.labels.cancel)
            .variant(ButtonVariant::Ghost)
            .size(Size::Sm)
            .on_click({
                let cancel = cancel.clone();
                move |_, window, cx| cancel(window, cx)
            });
        cancel_button.look.focus = Some(focus);
        let small = |this: gpui::Div| {
            this.text_size(theme.font_size(metrics.font_sm, window))
                .line_height(relative(metrics.line_height_normal))
        };
        let message = match &self.state {
            VoiceRecorderState::Waiting => self.labels.waiting,
            VoiceRecorderState::Unavailable => self.labels.unavailable,
            VoiceRecorderState::Recording { .. } => SharedString::default(),
        };
        let status = small(div())
            .id("status")
            .role(Role::Status)
            .aria_label(message.clone())
            .a11y_synthetic_children(|node| {
                node.parent_node().set_live(Live::Polite);
            })
            .when(!recording, |this| {
                this.flex_1()
                    .min_w_0()
                    .when(self.state == VoiceRecorderState::Unavailable, |this| {
                        this.text_color(color(palette.danger))
                    })
                    .child(message)
            });
        let sound = match self.state {
            VoiceRecorderState::Recording { time, levels } => {
                let time = format_playback(time);
                let dot = theme.font_size(metrics.font_sm, window) * 0.6;
                let clock = small(div())
                    .id("time")
                    .role(Role::Timer)
                    .aria_label(time.clone())
                    .flex()
                    .flex_none()
                    .items_center()
                    .gap(length(metrics.space_2))
                    .font_features(tabular_numbers())
                    .child(div().size(dot).rounded_full().bg(color(palette.danger)))
                    .child(time);
                let shown = &levels[levels.len().saturating_sub(BARS)..];
                let silence = std::iter::repeat_n(0., BARS - shown.len());
                let bars = silence.chain(shown.iter().copied()).map(|level| {
                    div()
                        .flex_1()
                        .h_full()
                        .flex()
                        .items_center()
                        .justify_end()
                        .child(
                            div()
                                .w(length(2.))
                                .h(relative(level.clamp(0., 1.)))
                                .min_h(length(2.))
                                .bg(color(palette.accent)),
                        )
                });
                let bars = div()
                    .flex()
                    .flex_1()
                    .min_w_0()
                    .h(length(28. * metrics.density_scale))
                    .children(bars);
                Some((clock, bars))
            }
            _ => None,
        };
        let (clock, bars) = sound.unzip();
        div()
            .id(self.id.clone())
            .role(Role::Group)
            .aria_label(self.labels.recorder)
            .flex()
            .items_center()
            .w_full()
            .max_w(length(704.))
            .min_w_0()
            .gap(length(metrics.space_2))
            .p(length(metrics.space_1))
            .border_1()
            .border_color(color(palette.border_strong))
            .rounded(length(metrics.radius_xl))
            .bg(color(palette.surface_raised))
            .on_key_down(move |event: &KeyDownEvent, window, cx| {
                if event.keystroke.key == "escape" && !event.keystroke.modifiers.modified() {
                    cx.stop_propagation();
                    cancel(window, cx);
                }
            })
            .child(cancel_button)
            .child(status)
            .children(clock)
            .children(bars)
            .child(
                IconButton::new((self.id, "send"), self.labels.send)
                    .icon(Icon::new(icons::ARROW_UP))
                    .variant(ButtonVariant::Primary)
                    .disabled(!recording)
                    .on_click(move |_, window, cx| send(window, cx)),
            )
    }
}
