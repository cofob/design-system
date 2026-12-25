use std::{f32::consts::PI, time::Duration};

use cofob_design_system::{Button, VoiceRecorder, VoiceRecorderLabels, VoiceRecorderState};
use gpui::{AnyElement, App, Div, IntoElement as _, ParentElement as _, Window};

use crate::example::{page, row, wide_example};

/// A recording of 12 seconds. The gallery does not use the microphone.
fn recording() -> VoiceRecorderState {
    let level = |index: usize| ((index as f32 * PI / 7.).sin() * (index as f32 * 0.9).cos()).abs();
    VoiceRecorderState::Recording {
        time: Duration::from_secs(12),
        levels: (0..32).map(level).collect(),
    }
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let labels = VoiceRecorderLabels {
        recorder: "Sprachnachricht".into(),
        waiting: "Warten auf das Mikrofon".into(),
        cancel: "Abbrechen".into(),
        send: "Senden".into(),
        unavailable: "Das Mikrofon ist nicht verfügbar.".into(),
    };
    let basic = recorder("basic", "Record", VoiceRecorderLabels::default(), window, cx);
    let translated = recorder("translated", "Aufnehmen", labels, window, cx);
    page(window, cx)
        .child(wide_example("Basic", basic))
        .child(wide_example("Translated", translated))
        .child(wide_example(
            "Recording",
            VoiceRecorder::new("recording", recording()),
        ))
        .child(wide_example(
            "Waiting",
            VoiceRecorder::new("waiting", VoiceRecorderState::Waiting),
        ))
        .child(wide_example(
            "Without a microphone",
            VoiceRecorder::new("unavailable", VoiceRecorderState::Unavailable),
        ))
}

/// A button that a recorder replaces.
fn recorder(
    id: &'static str,
    button: &'static str,
    labels: VoiceRecorderLabels,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let state = window.use_keyed_state(id, cx, |_, _| false);
    let set = {
        let state = state.clone();
        move |open: bool, cx: &mut App| {
            state.update(cx, |state, cx| {
                *state = open;
                cx.notify();
            });
        }
    };
    if !*state.read(cx) {
        let button = Button::new(id, button).on_click(move |_, _, cx| set(true, cx));
        return row(0.).child(button).into_any_element();
    }
    let send = set.clone();
    VoiceRecorder::new((id, 0_usize), recording())
        .labels(labels)
        .on_send(move |_, cx| send(false, cx))
        .on_cancel(move |_, cx| set(false, cx))
        .into_any_element()
}
