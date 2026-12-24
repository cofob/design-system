import { VideoPlayer } from "@cofob/design-system-react";

export function VideoPlayerLoopExample() {
  return (
    <VideoPlayer
      src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
      label="Silent loop"
      videoProps={{ muted: true, loop: true }}
    />
  );
}
