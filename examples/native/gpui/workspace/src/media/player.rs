//! Plays one sound file. The speaker is open only while the sound plays.

use std::{
    io::Cursor,
    sync::Arc,
    time::{Duration, Instant},
};

use cofob_design_system::{Playback, PlaybackAction};
use gpui::{AppContext as _, Context, Task};
use rodio::{Decoder, DeviceSinkBuilder, MixerDeviceSink, Source as _};

use crate::{store::Workspace, types::StoredFile};

type Sound = Decoder<Cursor<Arc<[u8]>>>;

fn decode(bytes: &Arc<[u8]>) -> Option<Sound> {
    let length = bytes.len() as u64;
    Decoder::builder()
        .with_data(Cursor::new(bytes.clone()))
        .with_byte_len(length)
        .build()
        .ok()
}

pub struct Player {
    bytes: Option<Arc<[u8]>>,
    /// The tests show the controls without a sound.
    devices: bool,
    /// The app does not know the format, or the file is not there.
    pub failed: bool,
    playback: Playback,
    /// The time and the position at the last start.
    started: Option<(Instant, Duration)>,
    /// The sound stops when this goes away.
    output: Option<(MixerDeviceSink, rodio::Player)>,
    timer: Option<Task<()>>,
}

impl Player {
    pub fn new(file: &StoredFile, cx: &mut Context<Self>) -> Self {
        let file = file.clone();
        let read = cx.background_spawn(async move {
            let bytes: Arc<[u8]> = file.read().ok()?.into_owned().into();
            let duration = decode(&bytes)?.total_duration();
            Some((bytes, duration))
        });
        cx.spawn(async move |this, cx| {
            let sound = read.await;
            this.update(cx, |this, cx| {
                match sound {
                    Some((bytes, duration)) => {
                        this.bytes = Some(bytes);
                        this.playback.duration = duration;
                    }
                    None => this.failed = true,
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
        Self {
            bytes: None,
            devices: Workspace::get(cx).options.devices,
            failed: false,
            playback: Playback {
                volume: 1.,
                ..Playback::default()
            },
            started: None,
            output: None,
            timer: None,
        }
    }

    pub fn ready(&self) -> bool {
        self.bytes.is_some()
    }

    pub const fn playback(&self) -> Playback {
        self.playback
    }

    /// The result is false if there is no speaker.
    pub fn act(&mut self, action: PlaybackAction, cx: &mut Context<Self>) -> bool {
        self.follow(cx);
        let playback = &mut self.playback;
        let mut done = true;
        match action {
            PlaybackAction::Play => {
                if playback
                    .duration
                    .is_some_and(|end| playback.position >= end)
                {
                    playback.position = Duration::ZERO;
                }
                done = self.start(cx);
            }
            PlaybackAction::Pause => self.stop(),
            PlaybackAction::Seek(position) => {
                playback.position = position;
                if playback.playing {
                    done = self.start(cx);
                }
            }
            PlaybackAction::SetVolume(volume) => {
                playback.volume = volume;
                playback.muted = false;
                self.apply_volume();
            }
            PlaybackAction::SetMuted(muted) => {
                playback.muted = muted;
                self.apply_volume();
            }
        }
        cx.notify();
        done
    }

    fn apply_volume(&self) {
        if let Some((_, player)) = &self.output {
            player.set_volume(if self.playback.muted {
                0.
            } else {
                self.playback.volume
            });
        }
    }

    fn stop(&mut self) {
        self.playback.playing = false;
        self.started = None;
        self.output = None;
        self.timer = None;
    }

    fn start(&mut self, cx: &mut Context<Self>) -> bool {
        self.stop();
        if self.devices {
            self.output = self.open_speaker();
            if self.output.is_none() {
                return false;
            }
            self.apply_volume();
        }
        self.playback.playing = true;
        self.started = Some((cx.background_executor().now(), self.playback.position));
        self.timer = Some(cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor()
                    .timer(Duration::from_millis(100))
                    .await;
                let playing = this.update(cx, |this, cx| {
                    this.follow(cx);
                    cx.notify();
                    this.playback.playing
                });
                if !playing.unwrap_or(false) {
                    return;
                }
            }
        }));
        true
    }

    fn open_speaker(&self) -> Option<(MixerDeviceSink, rodio::Player)> {
        let sound = decode(self.bytes.as_ref()?)?;
        let mut output = DeviceSinkBuilder::open_default_sink().ok()?;
        output.log_on_drop(false);
        let player = rodio::Player::connect_new(output.mixer());
        player.append(sound.skip_duration(self.playback.position));
        Some((output, player))
    }

    /// Moves the position, and stops at the end.
    fn follow(&mut self, cx: &Context<Self>) {
        let Some((started, from)) = self.started else {
            return;
        };
        let position = from + (cx.background_executor().now() - started);
        let silent = self
            .output
            .as_ref()
            .is_some_and(|(_, player)| player.empty());
        let end = self.playback.duration;
        let finished = end.map_or(silent, |end| position >= end);
        self.playback.position = end.map_or(position, |end| position.min(end));
        if finished {
            // This can run in the timer, which ends after this step.
            let timer = self.timer.take();
            self.stop();
            if let Some(timer) = timer {
                timer.detach();
            }
        }
    }
}
