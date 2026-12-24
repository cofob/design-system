<script lang="ts">
  import { DropdownMenu, Stack, Text } from "@cofob/design-system-svelte";

  const columns = [
    { id: "size", label: "Size" },
    { id: "owner", label: "Owner" },
  ];
  let visible = $state(["size"]);
</script>

<Stack gap="sm" align="center">
  <Text>Visible columns: {visible.join(", ") || "none"}</Text>
  <DropdownMenu
    label="Columns"
    items={columns.map((column) => ({
      ...column,
      type: "checkbox",
      checked: visible.includes(column.id),
      keepOpen: true,
    }))}
    onSelect={({ id }) => {
      visible = visible.includes(id) ? visible.filter((column) => column !== id) : [...visible, id];
    }}
  />
</Stack>
