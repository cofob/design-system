<script lang="ts">
  import type { Player } from "@cofob/design-system-asciinema-player";
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";
  import "@cofob/design-system-asciinema-player/styles.css";
  import { Button, Inline, Stack } from "@cofob/design-system-svelte";

  let player = $state.raw<Player>();
</script>

<Stack gap="sm">
  <AsciinemaPlayer
    source="/asciinema/design-system-demo.cast"
    options={{ controls: false, poster: "npt:0.5" }}
    label="Controlled checks"
    bind:player
  />
  <Inline gap="sm">
    <Button size="sm" onclick={() => player?.play()}>Play</Button>
    <Button size="sm" variant="secondary" onclick={() => player?.pause()}>Pause</Button>
    <Button size="sm" variant="secondary" onclick={() => player?.seek("100%")}>Skip to the end</Button>
  </Inline>
</Stack>
