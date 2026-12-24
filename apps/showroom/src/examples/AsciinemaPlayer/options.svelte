<script lang="ts">
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";
  import "@cofob/design-system-asciinema-player/styles.css";
</script>

<AsciinemaPlayer
  source="/asciinema/design-system-demo.cast"
  label="Slow checks"
  options={{ poster: "npt:1.5", speed: 0.5, loop: 2, terminalFontSize: "big" }}
/>
