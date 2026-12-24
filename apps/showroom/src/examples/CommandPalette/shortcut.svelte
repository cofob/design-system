<script lang="ts">
  import { Button, CommandPalette, Inline, Kbd } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "docs",
      label: "Docs",
      commands: [
        { id: "accessibility", label: "Accessibility", href: "/accessibility/" },
        { id: "migration", label: "Migration", href: "/migration/" },
      ],
    },
  ];
</script>

<Inline gap="sm">
  <CommandPalette shortcut="mod+k" {groups}>
    {#snippet trigger({ open, expanded, controls, keyShortcuts })}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        aria-keyshortcuts={keyShortcuts}
        onclick={open}
      >
        Search
      </Button>
    {/snippet}
  </CommandPalette>
  <Kbd keys={["Ctrl", "K"]} />
</Inline>
