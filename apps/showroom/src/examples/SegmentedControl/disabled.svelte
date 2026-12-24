<script lang="ts">
  import { SegmentedControl, Stack } from "@cofob/design-system-svelte";

  const plans = [
    { value: "free", label: "Free" },
    { value: "team", label: "Team" },
  ];
  const regions = [
    { value: "eu", label: "Europe" },
    { value: "us", label: "America" },
    { value: "ap", label: "Asia", disabled: true },
  ];
</script>

<Stack>
  <SegmentedControl label="Plan" options={plans} defaultValue="team" disabled />
  <SegmentedControl label="Region" options={regions} defaultValue="eu" />
</Stack>
