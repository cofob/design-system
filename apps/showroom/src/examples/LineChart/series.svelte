<script lang="ts">
  import { LineChart } from "@cofob/design-system-svelte";

  const series = [
    {
      label: "Search",
      points: [420, 460, 455, 510, 560, 540, 610, 650].map((y, index) => ({ x: index + 1, y })),
    },
    {
      label: "Links",
      points: [310, 300, 340, 330, 350, 390, 380, 400].map((y, index) => ({ x: index + 1, y })),
    },
    {
      label: "Feed",
      points: [120, 150, 140, 180, 170, 210, 220, 260].map((y, index) => ({ x: index + 1, y })),
    },
    {
      label: "Newsletter",
      points: [60, 40, 220, 70, 50, 240, 60, 45].map((y, index) => ({ x: index + 1, y })),
    },
  ];
</script>

<LineChart label="Visits by source" xLabel="Week" {series} />
