<script lang="ts">
  import { DropdownMenu, Stack, Text } from "@cofob/design-system-svelte";

  const densities = [
    { id: "compact", label: "Compact" },
    { id: "comfortable", label: "Comfortable" },
  ];
  let density = $state("compact");
</script>

<Stack gap="sm" align="center">
  <Text>Density: {density}</Text>
  <DropdownMenu
    label="View"
    items={[
      {
        id: "density",
        label: "Density",
        items: densities.map((item) => ({ ...item, type: "radio", checked: item.id === density })),
      },
    ]}
    onSelect={(item) => (density = item.id)}
  />
</Stack>
