<script lang="ts">
  import { RadioGroup } from "@cofob/design-system-svelte";

  const units = [
    { value: "metric", label: "Metric" },
    { value: "imperial", label: "Imperial" },
  ];
</script>

<RadioGroup name="units" label="Units" orientation="horizontal" defaultValue="metric" options={units} />
