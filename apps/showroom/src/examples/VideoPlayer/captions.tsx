import { VideoPlayer } from "@cofob/design-system-react";

const subtitles = `data:text/vtt,${encodeURIComponent("WEBVTT\n\n00:00.000 --> 00:02.000\nHello!")}`;

export function VideoPlayerCaptionsExample() {
  return (
    <VideoPlayer
      src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
      label="Greeting"
      videoProps={{ poster: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp" }}
    >
      <track kind="captions" src={subtitles} srcLang="en" label="English" default />
    </VideoPlayer>
  );
}
