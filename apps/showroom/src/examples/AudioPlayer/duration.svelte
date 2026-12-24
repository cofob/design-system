<script lang="ts">
  import { AudioPlayer } from "@cofob/design-system-svelte";
</script>

<AudioPlayer src="/audio/buzzer.wav" durationHint={2} audioProps={{ preload: "none" }} />
