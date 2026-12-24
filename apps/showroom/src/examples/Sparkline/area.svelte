<script lang="ts">
  import { Sparkline } from "@cofob/design-system-svelte";

  const errors = [2, 3, 2, 5, 4, 9, 14, 11];
</script>

<Sparkline values={errors} label="Errors: up from 2 to 11" tone="danger" area />
