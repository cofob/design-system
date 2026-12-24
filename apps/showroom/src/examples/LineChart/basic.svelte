<script lang="ts">
  import { LineChart } from "@cofob/design-system-svelte";

  const temperature = [19, 31, 45, 58, 69, 79, 88, 95, 99].map((y, index) => ({ x: index * 5, y }));

  const series = [{ label: "Kettle", points: temperature }];
</script>

<LineChart label="Water temperature" xLabel="Minutes" {series} />
