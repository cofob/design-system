<script lang="ts">
  import { Button, Dialog, Text } from "@cofob/design-system-svelte";
</script>

<Dialog title="Delete this project?" description="You cannot undo this action.">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Delete project
    </Button>
  {/snippet}
  <Text>All drafts and images in the project are removed.</Text>
  {#snippet footer()}
    <!-- A form with method="dialog" closes the dialog natively. -->
    <form method="dialog" class="cf-inline" data-gap="sm">
      <Button type="submit" variant="secondary">Cancel</Button>
      <Button type="submit" variant="danger">Delete</Button>
    </form>
  {/snippet}
</Dialog>
