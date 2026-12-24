<script lang="ts">
  import { Stack, Switch, Text } from "@cofob/design-system-svelte";

  let online = $state(true);
</script>

<Stack gap="sm">
  <Switch name="online" label="Show online status" bind:checked={online} />
  <Text>{online ? "Visible to your team" : "Hidden"}</Text>
</Stack>
