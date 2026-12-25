//! Plays one voice message at a time. The speaker is open only while a message plays.

use std::{
    fs,
    num::NonZero,
    time::{Duration, Instant},
};

use cofob_design_system::{Playback, PlaybackAction};
use gpui::{App, AppContext as _, Context, Entity, Global, Task};
use rodio::{DeviceSinkBuilder, MixerDeviceSink, buffer::SamplesBuffer};

use super::wav;
use crate::{
    data::voice::{RATE, hum},
    types::{Id, Voice},
};

struct Track {
    message: Id,
    voice: Voice,
    /// Where it started or stopped.
    position: Duration,
    /// Set while it plays.
    started: Option<Instant>,
    /// The sound stops when this goes away.
    _output: Option<(MixerDeviceSink, rodio::Player)>,
}

pub struct Player {
    /// The tests show the controls without a sound.
    devices: bool,
    track: Option<Track>,
    timer: Option<Task<()>>,
}

struct Shared(Entity<Player>);

impl Global for Shared {}

impl Player {
    pub fn start(devices: bool, cx: &mut App) {
        let player = cx.new(|_| Self {
            devices,
            track: None,
            timer: None,
        });
        cx.set_global(Shared(player));
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    pub fn playback(&self, message: &Id, voice: &Voice, cx: &App) -> Playback {
        let track = self.track.as_ref();
        let track = track.filter(|track| track.message == *message);
        Playback {
            playing: track.is_some_and(|track| track.started.is_some()),
            position: track.map_or(Duration::ZERO, |track| position(track, cx)),
            duration: Some(length(voice)),
            volume: 1.,
            muted: false,
        }
    }

    /// The result is false if there is no speaker.
    pub fn act(
        &mut self,
        message: &Id,
        voice: &Voice,
        action: PlaybackAction,
        cx: &mut Context<Self>,
    ) -> bool {
        let known = self.track.take();
        let known = known.filter(|track| track.message == *message);
        let at = known
            .as_ref()
            .map_or(Duration::ZERO, |track| position(track, cx));
        let playing = known.is_some_and(|track| track.started.is_some());
        let (at, playing) = match action {
            PlaybackAction::Play if at >= length(voice) => (Duration::ZERO, true),
            PlaybackAction::Play => (at, true),
            PlaybackAction::Pause => (at, false),
            PlaybackAction::Seek(at) => (at.min(length(voice)), playing),
            // A voice message has no volume.
            PlaybackAction::SetVolume(_) | PlaybackAction::SetMuted(_) => (at, playing),
        };
        let output = (playing && self.devices).then(|| sound(voice, at));
        let failed = matches!(output, Some(None));
        self.track = Some(Track {
            message: message.clone(),
            voice: voice.clone(),
            position: at,
            started: (playing && !failed).then(|| cx.background_executor().now()),
            _output: output.flatten(),
        });
        self.timer = playing.then(|| self.follow(cx));
        cx.notify();
        !failed
    }

    pub fn stop(&mut self, cx: &mut Context<Self>) {
        self.track = None;
        self.timer = None;
        cx.notify();
    }

    /// Moves the position while the sound plays.
    fn follow(&self, cx: &mut Context<Self>) -> Task<()> {
        cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor()
                    .timer(Duration::from_millis(100))
                    .await;
                let playing = this.update(cx, |this, cx| {
                    cx.notify();
                    this.finish(cx)
                });
                if !playing.unwrap_or(false) {
                    return;
                }
            }
        })
    }

    /// Goes back to the start at the end of the message. Returns whether it still plays.
    fn finish(&mut self, cx: &App) -> bool {
        let Some(track) = &self.track else {
            return false;
        };
        if position(track, cx) >= length(&track.voice) {
            self.track = None;
        }
        self.track
            .as_ref()
            .is_some_and(|track| track.started.is_some())
    }
}

fn length(voice: &Voice) -> Duration {
    Duration::from_secs_f32(voice.duration.max(0.))
}

fn position(track: &Track, cx: &App) -> Duration {
    let now = cx.background_executor().now();
    let played = track
        .started
        .map_or(Duration::ZERO, |started| now - started);
    (track.position + played).min(length(&track.voice))
}

fn sound(voice: &Voice, at: Duration) -> Option<(MixerDeviceSink, rodio::Player)> {
    let (samples, rate) = if voice.src.starts_with("voice:") {
        (hum(voice.duration, &voice.waveform), RATE)
    } else {
        wav::decode(&fs::read(voice.src.as_ref()).ok()?)?
    };
    let start = (at.as_secs_f32() * rate as f32) as usize;
    let rest = samples.get(start..)?.to_vec();
    let mut output = DeviceSinkBuilder::open_default_sink().ok()?;
    output.log_on_drop(false);
    let player = rodio::Player::connect_new(output.mixer());
    player.append(SamplesBuffer::new(
        NonZero::<u16>::MIN,
        NonZero::new(rate)?,
        rest,
    ));
    Some((output, player))
}
