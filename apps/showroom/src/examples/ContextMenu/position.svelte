<script lang="ts">
  import {
    Card,
    ContextMenu,
    getContextMenuPosition,
    Stack,
    Text,
    type MenuPosition,
  } from "@cofob/design-system-svelte";

  const actions = [
    { id: "add", label: "Add a pin" },
    { id: "center", label: "Center the map" },
  ];
  let position = $state<MenuPosition | null>(null);
</script>

<Stack gap="sm" style="inline-size: 100%">
  <Text>{position ? "Open" : "Closed"}</Text>
  <Card
    role="group"
    aria-label="Map"
    tabindex={0}
    style="block-size: 12rem"
    oncontextmenu={(event) => {
      event.preventDefault();
      position = getContextMenuPosition(event);
    }}
  />
  <ContextMenu
    label="Map actions"
    items={actions}
    {position}
    onPositionChange={(next) => (position = next)}
  />
</Stack>
