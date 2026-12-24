<script lang="ts">
  import { Calendar } from "@cofob/design-system-svelte";

  const times: Record<string, string> = {
    "2026-07-02": "3 h 20 min",
    "2026-07-09": "5 h 05 min",
    "2026-07-14": "1 h 45 min",
    "2026-07-21": "4 h 10 min",
  };
</script>

<Calendar defaultMonth="2026-07" today="2026-07-15">
  {#snippet renderDay(date)}{times[date]}{/snippet}
</Calendar>
