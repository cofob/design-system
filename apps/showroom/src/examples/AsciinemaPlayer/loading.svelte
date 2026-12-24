<script lang="ts">
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";
  import "@cofob/design-system-asciinema-player/styles.css";
  import { Stack, Text } from "@cofob/design-system-svelte";

  const labels = {
    loadingTitle: "Loading the recording",
    errorTitle: "Recording unavailable",
    fallbackLink: "Download the recording",
  };
  let status = $state("Loading");
</script>

<Stack gap="sm">
  <AsciinemaPlayer
    source="/asciinema/design-system-demo.cast"
    label="Checks with a fallback"
    options={{ poster: "npt:1" }}
    fallbackHref="/asciinema/design-system-demo.cast"
    {labels}
    onPlayerReady={() => (status = "Ready")}
    onPlayerLoadError={() => (status = "Failed")}
  />
  <Text>Player: {status}</Text>
</Stack>
