<script lang="ts">
  import { Button, ButtonGroup, DropdownMenu } from "@cofob/design-system-svelte";

  const actions = [
    { id: "schedule", label: "Schedule" },
    { id: "discard", label: "Discard", destructive: true },
  ];
</script>

<ButtonGroup label="Publish actions" attached>
  <Button variant="secondary">Publish</Button>
  <DropdownMenu label="More" items={actions} />
</ButtonGroup>
