<script lang="ts">
  import { Alert, Button } from "@cofob/design-system-svelte";

  let open = $state(true);
</script>

{#if open}
  <Alert
    tone="success"
    title="Changes saved"
    dismissible
    dismissLabel="Dismiss saved message"
    onDismiss={() => (open = false)}
  >
    The new version is live.
  </Alert>
{:else}
  <Button onclick={() => (open = true)}>Show alert</Button>
{/if}
