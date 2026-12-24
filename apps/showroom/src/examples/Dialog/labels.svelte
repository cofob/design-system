<script lang="ts">
  import { Button, Dialog, Text } from "@cofob/design-system-svelte";
</script>

<Dialog title="Comments" closeLabel="Close comments">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-label="Open 3 comments"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      3
    </Button>
  {/snippet}
  <Text>Three comments are open.</Text>
</Dialog>
