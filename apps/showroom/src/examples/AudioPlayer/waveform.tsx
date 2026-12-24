import { AudioPlayer } from "@cofob/design-system-react";

const levels = [
  0.1, 0.4, 0.7, 0.5, 0.9, 0.6, 0.3, 0.5, 0.8, 1, 0.7, 0.4, 0.2, 0.5, 0.6, 0.3, 0.1, 0.4, 0.6, 0.2,
];

export function AudioPlayerWaveformExample() {
  return (
    <AudioPlayer
      src="/audio/buzzer.wav"
      durationHint={2}
      waveform={levels}
      labels={{ play: "Play voice message", pause: "Pause voice message" }}
      audioProps={{ preload: "none" }}
    />
  );
}
