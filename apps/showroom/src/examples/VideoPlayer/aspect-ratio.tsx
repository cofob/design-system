import { VideoPlayer } from "@cofob/design-system-react";

export function VideoPlayerAspectRatioExample() {
  return (
    <VideoPlayer
      src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
      label="Wide video"
      aspectRatio="21 / 9"
    />
  );
}
