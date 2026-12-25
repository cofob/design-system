use std::time::Duration;

use cofob_design_system::{AudioPlayer, AudioPlayerLabels, Playback, PlaybackAction, Text};
use gpui::{App, Div, ElementId, ParentElement as _, Styled as _, Window, div};

use crate::example::{page, wide_example};

const LEVELS: [f32; 20] = [
    0.1, 0.4, 0.7, 0.5, 0.9, 0.6, 0.3, 0.5, 0.8, 1., 0.7, 0.4, 0.2, 0.5, 0.6, 0.3, 0.1, 0.4, 0.6,
    0.2,
];

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let status = window.use_keyed_state("status", cx, |_, _| "Not started");
    let shown = *status.read(cx);
    let labels = AudioPlayerLabels {
        play: "Abspielen".into(),
        pause: "Pause".into(),
        timeline: "Position".into(),
        mute: "Stummschalten".into(),
        unmute: "Ton einschalten".into(),
        volume: "Lautstärke".into(),
    };
    let voice = AudioPlayerLabels {
        play: "Play voice message".into(),
        pause: "Pause voice message".into(),
        ..Default::default()
    };
    let mut player = |id| player(id, |_, _| {}, window, cx);
    let examples = [
        wide_example("Basic", player("basic")),
        wide_example("Translated labels", player("labels").labels(labels)),
        wide_example("Disabled", player("disabled").disabled(true)),
        wide_example("Voice message", player("voice").waveform(LEVELS).labels(voice)),
    ];
    let [basic, labels, disabled, voice] = examples;
    let events = self::player(
        "events",
        move |action, cx| {
            let text = match action {
                PlaybackAction::Play => "Playing",
                PlaybackAction::Pause => "Paused",
                _ => return,
            };
            status.update(cx, |status, cx| {
                *status = text;
                cx.notify();
            });
        },
        window,
        cx,
    );
    page(window, cx)
        .child(basic)
        .child(wide_example(
            "Playback events",
            div()
                .flex()
                .flex_col()
                .gap_2()
                .child(events)
                .child(Text::new(shown)),
        ))
        .child(labels)
        .child(disabled)
        .child(voice)
}

/// A player with a state that moves without a sound.
fn player(
    id: &'static str,
    report: impl Fn(PlaybackAction, &mut App) + 'static,
    window: &mut Window,
    cx: &mut App,
) -> AudioPlayer {
    const LENGTH: Duration = Duration::from_secs(2);
    const STEP: Duration = Duration::from_millis(100);
    let state = window.use_keyed_state(ElementId::from((id, 0_usize)), cx, |_, _| Playback {
        duration: Some(LENGTH),
        ..Default::default()
    });
    let playback = *state.read(cx);
    AudioPlayer::new(id, playback).on_action(move |action, window, cx| {
        report(action, cx);
        state.update(cx, |playback, cx| {
            match action {
                PlaybackAction::Play => {
                    playback.playing = true;
                    if playback.position >= LENGTH {
                        playback.position = Duration::ZERO;
                    }
                    cx.spawn_in(window, async move |state, cx| {
                        loop {
                            cx.background_executor().timer(STEP).await;
                            let playing = state.update(cx, |playback, cx| {
                                if playback.playing {
                                    playback.position = (playback.position + STEP).min(LENGTH);
                                    playback.playing = playback.position < LENGTH;
                                    cx.notify();
                                }
                                playback.playing
                            });
                            if !playing.unwrap_or(false) {
                                break;
                            }
                        }
                    })
                    .detach();
                }
                PlaybackAction::Pause => playback.playing = false,
                PlaybackAction::Seek(position) => playback.position = position,
                PlaybackAction::SetVolume(volume) => {
                    (playback.volume, playback.muted) = (volume, false);
                }
                PlaybackAction::SetMuted(muted) => playback.muted = muted,
            }
            cx.notify();
        });
    })
}
