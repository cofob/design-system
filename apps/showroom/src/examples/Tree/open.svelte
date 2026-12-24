<script lang="ts">
  import { Stack, Text, Tree } from "@cofob/design-system-svelte";

  let event = $state("No event");
</script>

<Stack gap="sm">
  <Tree
    label="Scene"
    typeahead={false}
    onOpen={(id) => (event = `Open ${id}`)}
    onItemContextMenu={(id, mouseEvent) => {
      mouseEvent.preventDefault();
      event = `Menu of ${id}`;
    }}
    items={[
      { id: "camera", label: "Camera" },
      { id: "lamp", label: "Lamp", children: [{ id: "bulb", label: "Bulb" }] },
    ]}
  />
  <Text>{event}</Text>
</Stack>
