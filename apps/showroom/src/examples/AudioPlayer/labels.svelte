<script lang="ts">
  import { AudioPlayer } from "@cofob/design-system-svelte";

  const labels = {
    play: "Abspielen",
    pause: "Pause",
    timeline: "Position",
    mute: "Stummschalten",
    unmute: "Ton einschalten",
    volume: "Lautstärke",
  };
</script>

<AudioPlayer lang="de" src="/audio/buzzer.wav" {labels} />
