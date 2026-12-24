<script lang="ts">
  import { Button } from "@cofob/design-system-svelte";

  let loading = $state(false);

  async function publish() {
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    loading = false;
  }
</script>

<Button {loading} onclick={publish}>Publish</Button>
