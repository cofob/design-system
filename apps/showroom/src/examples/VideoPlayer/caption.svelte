<script lang="ts">
  import { VideoPlayer } from "@cofob/design-system-svelte";
</script>

<VideoPlayer
  src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
  label="Animated sticker"
  caption="A sticker from the Chris pack."
  durationHint={2}
  videoProps={{ preload: "none" }}
/>
