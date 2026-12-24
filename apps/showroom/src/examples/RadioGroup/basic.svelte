<script lang="ts">
  import { RadioGroup } from "@cofob/design-system-svelte";

  const plans = [
    { value: "starter", label: "Starter" },
    { value: "pro", label: "Pro" },
  ];
</script>

<RadioGroup name="plan" label="Plan" defaultValue="pro" options={plans} />
