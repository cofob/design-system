import { AudioPlayer } from "@cofob/design-system-react";

export function AudioPlayerDurationExample() {
  return <AudioPlayer src="/audio/buzzer.wav" durationHint={2} audioProps={{ preload: "none" }} />;
}
