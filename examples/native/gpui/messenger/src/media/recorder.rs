//! Records a voice message. The microphone is open from the press on the button until the recorder goes away.

use std::{
    path::Path,
    sync::{
        Arc, Mutex, PoisonError,
        atomic::{AtomicBool, Ordering},
    },
    thread,
    time::Duration,
};

use cofob_design_system::VoiceRecorderState;
use rodio::{Source as _, microphone::MicrophoneBuilder};

use super::wav;
use crate::{store::files, types::Voice};

/// The number of levels in a second.
const LEVELS: u32 = 10;
/// The number of bars in a message.
const BARS: usize = 48;

#[derive(Default)]
struct Recording {
    /// Zero until the microphone starts.
    rate: u32,
    samples: Vec<f32>,
    levels: Vec<f32>,
    failed: bool,
}

pub struct Recorder {
    recording: Arc<Mutex<Recording>>,
    stop: Arc<AtomicBool>,
}

impl Recorder {
    /// Without devices, it is the same as a computer without a microphone.
    pub fn start(devices: bool) -> Self {
        let recorder = Self {
            recording: Arc::new(Mutex::new(Recording {
                failed: !devices,
                ..Recording::default()
            })),
            stop: Arc::default(),
        };
        if devices {
            let (recording, stop) = (recorder.recording.clone(), recorder.stop.clone());
            thread::spawn(move || {
                if record(&recording, &stop).is_none() {
                    lock(&recording).failed = true;
                }
            });
        }
        recorder
    }

    pub fn state(&self) -> VoiceRecorderState {
        let recording = lock(&self.recording);
        if recording.failed {
            VoiceRecorderState::Unavailable
        } else if recording.rate == 0 {
            VoiceRecorderState::Waiting
        } else {
            VoiceRecorderState::Recording {
                time: Duration::from_secs_f32(seconds(&recording)),
                levels: recording.levels.as_slice().into(),
            }
        }
    }

    /// Saves the recording in the folder. The result is empty if there is no sound.
    pub fn finish(self, folder: &Path) -> Option<Voice> {
        self.stop.store(true, Ordering::Relaxed);
        let recording = lock(&self.recording);
        if recording.samples.is_empty() {
            return None;
        }
        let bytes = wav::encode(&recording.samples, recording.rate);
        Some(Voice {
            src: files::write_file(folder, "voice.wav", &bytes).ok()?,
            duration: seconds(&recording),
            waveform: bars(&recording.levels),
        })
    }
}

impl Drop for Recorder {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
    }
}

fn lock(recording: &Mutex<Recording>) -> std::sync::MutexGuard<'_, Recording> {
    recording.lock().unwrap_or_else(PoisonError::into_inner)
}

fn seconds(recording: &Recording) -> f32 {
    recording.samples.len() as f32 / recording.rate.max(1) as f32
}

/// Reads the microphone until the recorder stops. The result is empty if there is no microphone.
fn record(recording: &Mutex<Recording>, stop: &AtomicBool) -> Option<()> {
    let microphone = MicrophoneBuilder::new()
        .default_device()
        .ok()?
        .default_config()
        .ok()?
        .open_stream()
        .ok()?;
    let rate = microphone.sample_rate().get();
    let channels = usize::from(microphone.channels().get());
    let part = (rate / LEVELS) as usize;
    let mut samples = Vec::with_capacity(part);
    let mut frame = Vec::with_capacity(channels);
    for sample in microphone {
        if stop.load(Ordering::Relaxed) {
            break;
        }
        frame.push(sample);
        if frame.len() < channels {
            continue;
        }
        samples.push(frame.drain(..).sum::<f32>() / channels as f32);
        if samples.len() == part {
            let mut recording = lock(recording);
            recording.rate = rate;
            recording.levels.push(level(&samples));
            recording.samples.append(&mut samples);
        }
    }
    Some(())
}

/// How loud the sound is, from 0 to 1. Speech is far below the largest value.
fn level(samples: &[f32]) -> f32 {
    let power: f32 = samples.iter().map(|sample| sample * sample).sum();
    ((power / samples.len().max(1) as f32).sqrt() * 4.).min(1.)
}

fn bars(levels: &[f32]) -> Vec<f32> {
    let count = levels.len().min(BARS);
    (0..count)
        .map(|index| {
            let part = &levels[index * levels.len() / count..(index + 1) * levels.len() / count];
            part.iter().sum::<f32>() / part.len() as f32
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_long_recording_has_a_fixed_number_of_bars() {
        assert_eq!(bars(&[0.5; 1000]), [0.5; BARS]);
        assert_eq!(bars(&[0.1, 0.9]), [0.1, 0.9]);
        assert!(bars(&[]).is_empty());
    }
}
