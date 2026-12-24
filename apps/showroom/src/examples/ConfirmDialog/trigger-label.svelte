<script lang="ts">
  import { Button, ConfirmDialog } from "@cofob/design-system-svelte";
</script>

<ConfirmDialog title="Clear 3 alerts?" confirmLabel="Clear">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-label="Clear 3 alerts"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>3</Button
    >
  {/snippet}
</ConfirmDialog>
