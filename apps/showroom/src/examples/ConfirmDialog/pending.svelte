<script lang="ts">
  import { Button, ConfirmDialog } from "@cofob/design-system-svelte";

  const restart = () => new Promise((resolve) => setTimeout(resolve, 1500));
</script>

<ConfirmDialog title="Restart the server?" confirmLabel="Restart" onConfirm={restart}>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Restart server</Button
    >
  {/snippet}
</ConfirmDialog>
