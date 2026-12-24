<script lang="ts">
  import { LineChart } from "@cofob/design-system-svelte";
  import type { LineChartSeries } from "@cofob/design-system-svelte";

  const errors = [2, 1, 0, 0, 3, 8, 21, 34, 12, 5, 3, 2].map((y, index) => ({
    x: Date.UTC(2026, 11, 3, index * 2),
    y,
  }));

  const series: LineChartSeries[] = [
    { label: "Failed requests", tone: "danger", area: true, points: errors },
  ];
</script>

<LineChart label="Errors" xType="time" {series} />
