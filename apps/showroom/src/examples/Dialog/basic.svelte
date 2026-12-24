<script lang="ts">
  import { Button, Dialog, Text } from "@cofob/design-system-svelte";
</script>

<Dialog title="About this site">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      About this site
    </Button>
  {/snippet}
  <Text>Version 2.4, released on 14 July.</Text>
</Dialog>
