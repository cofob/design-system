<script lang="ts">
  import { Sparkline } from "@cofob/design-system-svelte";

  const requests = [12, 18, 15, 22, 19, 28, 34, 31, 42, 48];
</script>

<Sparkline values={requests} label="Requests: up from 12 to 48" />
