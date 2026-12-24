<script lang="ts">
  import { Button, ConfirmDialog, Text } from "@cofob/design-system-svelte";
</script>

<ConfirmDialog title="Remove Mira?" tone="danger" confirmLabel="Remove">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Remove Mira</Button
    >
  {/snippet}
  <Text>Mira loses access to 3 projects.</Text>
</ConfirmDialog>
