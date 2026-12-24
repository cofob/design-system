<script lang="ts">
  import { AudioPlayer, Stack, Text } from "@cofob/design-system-svelte";

  let status = $state("Not started");
</script>

<Stack gap="sm">
  <AudioPlayer
    src="/audio/buzzer.wav"
    audioProps={{ onplay: () => (status = "Playing"), onended: () => (status = "Finished") }}
  />
  <Text>{status}</Text>
</Stack>
