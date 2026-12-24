<script lang="ts">
  import { Button, ContextMenu } from "@cofob/design-system-svelte";

  const actions = [
    { id: "rename", label: "Rename" },
    { id: "delete", label: "Delete", destructive: true },
  ];
</script>

<ContextMenu label="File actions" items={actions} onSelect={(item) => console.log("Selected", item.id)}>
  <Button variant="secondary">report.pdf</Button>
</ContextMenu>
