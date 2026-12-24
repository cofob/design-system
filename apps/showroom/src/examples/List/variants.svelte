<script lang="ts">
  import { List, Stack } from "@cofob/design-system-svelte";

  const regions = [
    { id: "frankfurt", title: "Frankfurt", trailing: "12 ms" },
    { id: "helsinki", title: "Helsinki", trailing: "31 ms" },
  ];
</script>

<Stack gap="lg">
  <List variant="plain" items={regions} aria-label="Plain" />
  <List variant="divided" items={regions} aria-label="Divided" />
  <List variant="bordered" items={regions} aria-label="Bordered" />
</Stack>
