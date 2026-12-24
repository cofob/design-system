<script lang="ts">
  import { Button, ConfirmDialog } from "@cofob/design-system-svelte";

  async function transfer() {
    throw new Error("The new owner has no account.");
  }
</script>

<ConfirmDialog
  title="Transfer this project?"
  confirmLabel="Transfer"
  onConfirm={transfer}
  formatError={(error) => (error instanceof Error ? error.message : "The transfer failed. Try again.")}
>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Transfer project</Button
    >
  {/snippet}
</ConfirmDialog>
