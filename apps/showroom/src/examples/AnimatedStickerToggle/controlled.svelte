<script lang="ts">
  import { AnimatedStickerToggle, Stack, Text } from "@cofob/design-system-svelte";

  let enabled = $state(true);
</script>

<Stack gap="sm">
  <AnimatedStickerToggle label="Sticker motion" {enabled} onEnabledChange={(next) => (enabled = next)} />
  <Text>{enabled ? "On" : "Off"}</Text>
</Stack>
