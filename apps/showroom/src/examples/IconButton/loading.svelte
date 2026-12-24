<script lang="ts">
  import { IconButton } from "@cofob/design-system-svelte";
  import { RefreshCw } from "@lucide/svelte";

  let loading = $state(false);

  async function refresh() {
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    loading = false;
  }
</script>

<IconButton label="Refresh" {loading} onclick={refresh}><RefreshCw aria-hidden="true" /></IconButton>
