<script lang="ts">
  import { Button, Drawer, Text } from "@cofob/design-system-svelte";
</script>

<Drawer title="History">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Show history
    </Button>
  {/snippet}
  <Text>Mira changed the title at 09:41.</Text>
</Drawer>
