<script lang="ts">
  import { Button, CommandPalette, Stack } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "display",
      label: "Display",
      commands: [
        {
          id: "theme",
          label: "Theme",
          groups: [
            {
              id: "themes",
              label: "Themes",
              commands: [
                { id: "light", label: "Light" },
                { id: "dark", label: "Dark" },
              ],
            },
          ],
        },
        { id: "compact", label: "Compact view" },
      ],
    },
  ];

  let preference = $state("None");
</script>

<Stack gap="sm">
  <CommandPalette backLabel="All commands" {groups} onSelect={(command) => (preference = command.id)}>
    {#snippet trigger({ open, expanded, controls })}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={open}
      >
        Preferences
      </Button>
    {/snippet}
  </CommandPalette>
  <output>{preference}</output>
</Stack>
