<script lang="ts">
  import { Button, CommandPalette } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "pages",
      label: "Pages",
      commands: [
        { id: "components", label: "Components", href: "/components/" },
        { id: "installation", label: "Installation", href: "/installation/" },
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
      Go to page
    </Button>
  {/snippet}
</CommandPalette>
