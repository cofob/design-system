<script lang="ts">
  import { LineChart } from "@cofob/design-system-svelte";

  const temperature = [-2, -3, -3, -4, -2, 1, 4, 5, 3, 1, 0, -1].map((y, index) => ({
    x: Date.UTC(2026, 11, 3, index * 2),
    y,
  }));

  const formatX = { hour: "2-digit", minute: "2-digit" } as const;
  const formatY = { style: "unit", unit: "celsius" } as const;
  const series = [{ label: "Berlin", points: temperature }];
</script>

<LineChart
  label="Temperature on 3 December"
  xType="time"
  timeZone="Europe/Berlin"
  locale="en-GB"
  {formatX}
  {formatY}
  {series}
/>
