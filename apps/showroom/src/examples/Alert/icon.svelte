<script lang="ts">
  import { Alert } from "@cofob/design-system-svelte";
  import { TriangleAlert } from "@lucide/svelte";
</script>

<Alert tone="warning" title="Storage is almost full">
  {#snippet icon()}<TriangleAlert aria-hidden="true" />{/snippet}
  9.6 GB of 10 GB used.
</Alert>
