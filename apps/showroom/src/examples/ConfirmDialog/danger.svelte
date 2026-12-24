<script lang="ts">
  import { Button, ConfirmDialog } from "@cofob/design-system-svelte";
</script>

<ConfirmDialog
  title="Delete this project?"
  description="You cannot undo this action."
  tone="danger"
  confirmLabel="Delete project"
  cancelLabel="Keep project"
>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Delete project</Button
    >
  {/snippet}
</ConfirmDialog>
