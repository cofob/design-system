<script lang="ts">
  import { Select } from "@cofob/design-system-svelte";

  const regions = [
    { value: "eu", label: "Europe" },
    { value: "us", label: "North America" },
    { value: "ap", label: "Asia Pacific" },
  ];
</script>

<Select label="Region" name="region" defaultValue="eu" options={regions} />
