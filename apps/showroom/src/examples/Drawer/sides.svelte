<script lang="ts">
  import { Button, Drawer, Inline, Text } from "@cofob/design-system-svelte";

  const drawers = [
    { side: "left", label: "Left" },
    { side: "top", label: "Top" },
    { side: "bottom", label: "Bottom" },
  ] as const;
</script>

<Inline gap="sm">
  {#each drawers as { side, label } (side)}
    <Drawer title={`${label} drawer`} {side}>
      {#snippet trigger({ open, expanded, controls })}
        <Button
          variant="secondary"
          aria-haspopup="dialog"
          aria-controls={controls}
          aria-expanded={expanded}
          onclick={open}
        >
          {label}
        </Button>
      {/snippet}
      <Text>Opens from the {side}.</Text>
    </Drawer>
  {/each}
</Inline>
