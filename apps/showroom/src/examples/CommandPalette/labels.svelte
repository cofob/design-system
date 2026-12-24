<script lang="ts">
  import { Button, CommandPalette } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "people",
      label: "People",
      commands: [
        { id: "mira", label: "Mira" },
        { id: "sam", label: "Sam" },
      ],
    },
  ];
</script>

<CommandPalette
  label="Assign to"
  placeholder="Search people"
  emptyLabel="No people found"
  closeLabel="Close people search"
  {groups}
>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Assign
    </Button>
  {/snippet}
</CommandPalette>
