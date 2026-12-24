<script lang="ts">
  import { Alert, Button } from "@cofob/design-system-svelte";

  let open = $state(true);
</script>

{#if open}
  <Alert
    variant="banner"
    tone="warning"
    dismissible
    dismissLabel="Dismiss banner"
    onDismiss={() => (open = false)}
  >
    The editor is read-only on Sunday from 02:00 to 04:00.
  </Alert>
{:else}
  <Button onclick={() => (open = true)}>Show banner</Button>
{/if}
