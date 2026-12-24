<script lang="ts">
  import { VideoPlayer } from "@cofob/design-system-svelte";

  const labels = {
    play: "Abspielen",
    pause: "Pause",
    timeline: "Position",
    mute: "Stummschalten",
    unmute: "Ton einschalten",
    volume: "Lautstärke",
    fullscreen: "Vollbild",
    exitFullscreen: "Vollbild beenden",
  };
</script>

<VideoPlayer
  lang="de"
  src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
  label="Chris winkt"
  {labels}
/>
