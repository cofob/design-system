<script lang="ts">
  import { Calendar } from "@cofob/design-system-svelte";

  const isWeekend = (date: string) => [0, 6].includes(new Date(date).getUTCDay());
</script>

<Calendar min="2026-07-06" max="2026-08-14" today="2026-07-06" isDateDisabled={isWeekend} />
