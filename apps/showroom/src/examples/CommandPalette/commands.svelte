<script lang="ts">
  import { Button, CommandPalette } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "navigation",
      label: "Navigation",
      commands: [
        { id: "foundations", label: "Foundations", keywords: ["color", "theme"], href: "/foundations/" },
      ],
    },
    {
      id: "note",
      label: "Note",
      commands: [
        { id: "new", label: "New note", description: "Start an empty note", shortcut: "N" },
        { id: "archive", label: "Archive", description: "Select a note first", disabled: true },
      ],
    },
  ];
</script>

<CommandPalette {groups}>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Open commands
    </Button>
  {/snippet}
</CommandPalette>
