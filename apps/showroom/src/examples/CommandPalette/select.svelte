<script lang="ts">
  import { Button, CommandPalette, Stack, Text } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "status",
      label: "Set status",
      commands: [
        { id: "todo", label: "To do" },
        { id: "done", label: "Done" },
      ],
    },
  ];

  let status = $state("To do");
</script>

<Stack gap="sm">
  <CommandPalette {groups} onSelect={(command) => (status = command.label)}>
    {#snippet trigger({ open, expanded, controls })}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={open}
      >
        Change status
      </Button>
    {/snippet}
  </CommandPalette>
  <Text>Status: {status}</Text>
</Stack>
