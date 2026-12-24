<script lang="ts">
  import { Button, Skeleton, Stack, Text } from "@cofob/design-system-svelte";

  let loading = $state(false);

  async function load() {
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    loading = false;
  }
</script>

<Stack gap="md">
  <div aria-busy={loading}>
    {#if loading}
      <Skeleton variant="text" width="14rem" />
    {:else}
      <Text>Last sync: 2 minutes ago</Text>
    {/if}
  </div>
  <Button onclick={load}>Refresh</Button>
</Stack>
