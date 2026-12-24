<script lang="ts">
  import { Slider, Stack, Text } from "@cofob/design-system-svelte";

  let saved = $state(30);
</script>

<Stack gap="sm">
  <Slider
    label="Screen brightness"
    name="brightness"
    defaultValue={30}
    onValueCommit={(value) => (saved = value)}
  />
  <Text>Saved: {saved}</Text>
</Stack>
