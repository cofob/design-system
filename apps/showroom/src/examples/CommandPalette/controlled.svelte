<script lang="ts">
  import { Button, CommandPalette, Stack, Text } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "view",
      label: "View",
      commands: [
        { id: "zoom-in", label: "Zoom in" },
        { id: "zoom-out", label: "Zoom out" },
      ],
    },
  ];

  let open = $state(false);
</script>

<Stack gap="sm">
  <Button onclick={() => (open = true)}>Change view</Button>
  <Text>{open ? "Open" : "Closed"}</Text>
  <CommandPalette {open} onOpenChange={(next) => (open = next)} {groups} />
</Stack>
