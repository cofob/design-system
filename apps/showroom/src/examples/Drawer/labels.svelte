<script lang="ts">
  import { Button, Drawer, Text } from "@cofob/design-system-svelte";
</script>

<Drawer title="Messages" closeLabel="Close messages">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-label="Open 5 messages"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      5
    </Button>
  {/snippet}
  <Text>Five messages are new.</Text>
</Drawer>
