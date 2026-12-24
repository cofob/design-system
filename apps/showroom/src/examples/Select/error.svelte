<script lang="ts">
  import { Select } from "@cofob/design-system-svelte";

  const plans = [
    { value: "free", label: "Free" },
    { value: "team", label: "Team" },
  ];
</script>

<Select label="Plan" name="plan" options={plans} error="This plan does not include private notes." />
