<script lang="ts">
  import { RadioGroup } from "@cofob/design-system-svelte";

  const channels = [
    { value: "stable", label: "Stable" },
    { value: "beta", label: "Beta" },
  ];
</script>

<RadioGroup name="channel" label="Release channel" defaultValue="stable" options={channels} disabled />
