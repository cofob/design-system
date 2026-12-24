<script lang="ts">
  import { DropdownMenu, Stack, Text } from "@cofob/design-system-svelte";

  const orders = [
    { id: "newest", label: "Newest" },
    { id: "oldest", label: "Oldest" },
  ];
  let open = $state(false);
  let order = $state("newest");
</script>

<Stack gap="sm" align="center">
  <Text>{open ? "Open" : "Closed"}, selected: {order}</Text>
  <DropdownMenu
    {open}
    onOpenChange={(next) => (open = next)}
    label="Sort"
    items={orders}
    onSelect={(item) => (order = item.id)}
  />
</Stack>
