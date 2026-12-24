import { AudioPlayer } from "@cofob/design-system-react";

const labels = {
  play: "Abspielen",
  pause: "Pause",
  timeline: "Position",
  mute: "Stummschalten",
  unmute: "Ton einschalten",
  volume: "Lautstärke",
};

export function AudioPlayerLabelsExample() {
  return <AudioPlayer lang="de" src="/audio/buzzer.wav" labels={labels} />;
}
