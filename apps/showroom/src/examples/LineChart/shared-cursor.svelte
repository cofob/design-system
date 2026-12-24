<script lang="ts">
  import { LineChart, Stack } from "@cofob/design-system-svelte";

  const hours = Array.from({ length: 48 }, (_, hour) => {
    const day = 1 - Math.cos((hour * Math.PI) / 12);
    return {
      time: Date.UTC(2026, 11, 2, hour),
      requests: Math.round(800 + 1400 * day + 90 * (hour % 5)),
      errorRate: (hour === 34 ? 9 : 1 + (hour % 4)) / 1000,
    };
  });
  const requests = [
    { label: "Requests", area: true, points: hours.map(({ time, requests }) => ({ x: time, y: requests })) },
  ];
  const errors = [
    {
      label: "Error rate",
      tone: "danger" as const,
      points: hours.map(({ time, errorRate }) => ({ x: time, y: errorRate })),
    },
  ];
  const percent = { style: "percent", maximumFractionDigits: 1 } as const;

  let cursor = $state<number | null>(null);
</script>

<Stack>
  <LineChart
    label="Requests by hour"
    xType="time"
    series={requests}
    bind:cursor
    style="--cf-line-chart-axis-width: 3rem"
  />
  <LineChart
    label="Errors by hour"
    xType="time"
    series={errors}
    formatY={percent}
    bind:cursor
    style="--cf-line-chart-axis-width: 3rem; --cf-line-chart-height: 5rem"
  />
</Stack>
