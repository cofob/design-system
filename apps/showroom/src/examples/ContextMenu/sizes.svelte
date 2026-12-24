<script lang="ts">
  import { Button, ContextMenu, Inline } from "@cofob/design-system-svelte";

  const views = [
    { id: "list", label: "List" },
    { id: "board", label: "Board" },
  ];
</script>

<Inline gap="sm">
  <ContextMenu label="Small" items={views} size="sm">
    <Button variant="secondary">Small</Button>
  </ContextMenu>
  <ContextMenu label="Medium" items={views} size="md">
    <Button variant="secondary">Medium</Button>
  </ContextMenu>
  <ContextMenu label="Large" items={views} size="lg">
    <Button variant="secondary">Large</Button>
  </ContextMenu>
</Inline>
