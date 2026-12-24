<script lang="ts">
  import { Button, ConfirmDialog } from "@cofob/design-system-svelte";
</script>

<ConfirmDialog title="Publish this post?" confirmLabel="Publish" onConfirm={() => console.log("Published")}>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Publish</Button
    >
  {/snippet}
</ConfirmDialog>
