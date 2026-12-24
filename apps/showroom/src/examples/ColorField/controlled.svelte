<script lang="ts">
  import { ColorField, Stack, Text } from "@cofob/design-system-svelte";

  let color = $state("#7c3aed");
  let saved = $state("#7c3aed");
</script>

<Stack gap="sm">
  <ColorField
    label="Label color"
    name="label-color"
    value={color}
    onValueChange={(value) => (color = value)}
    onValueCommit={(value) => (saved = value)}
  />
  <Text>Current: {color}. Saved: {saved}</Text>
</Stack>
