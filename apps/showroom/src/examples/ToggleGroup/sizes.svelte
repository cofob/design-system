<script lang="ts">
  import { Stack, ToggleGroup } from "@cofob/design-system-svelte";

  const items = [
    { value: "size", label: "Size" },
    { value: "date", label: "Date" },
  ];
</script>

<Stack gap="sm" align="start">
  <ToggleGroup label="Extra small columns" size="xs" defaultValue={["size"]} {items} />
  <ToggleGroup label="Small columns" size="sm" defaultValue={["size"]} {items} />
  <ToggleGroup label="Medium columns" defaultValue={["size"]} {items} />
  <ToggleGroup label="Large columns" size="lg" defaultValue={["size"]} {items} />
</Stack>
