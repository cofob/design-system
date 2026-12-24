<script lang="ts">
  import { Button, Spinner, Stack, Text } from "@cofob/design-system-svelte";

  let loading = $state(false);

  async function load() {
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    loading = false;
  }
</script>

<Stack gap="md" align="start">
  <Button onclick={load}>Refresh</Button>
  {#if loading}
    <Spinner label="Loading the total" />
  {:else}
    <Text>Total: 214 notes</Text>
  {/if}
</Stack>
