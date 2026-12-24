<script lang="ts">
  import { Sparkline } from "@cofob/design-system-svelte";

  const load = [41, 43, 42, 44, 43, 42, 45, 43];
</script>

<Sparkline values={load} label="CPU load: steady at 43%" min={0} max={100} area />
