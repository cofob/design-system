<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const regions = [
    { value: "eu", label: "Europe" },
    { value: "us", label: "North America" },
  ];
</script>

<Combobox label="Region" options={regions} defaultValue="eu" disabled />
