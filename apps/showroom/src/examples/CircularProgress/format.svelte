<script lang="ts">
  import { CircularProgress } from "@cofob/design-system-svelte";
</script>

<CircularProgress
  label="Completed lessons"
  value={3}
  max={8}
  formatValue={(_percentage, value, max) => `${value} / ${max}`}
/>
