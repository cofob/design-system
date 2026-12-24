<script lang="ts">
  import { CheckboxGroup } from "@cofob/design-system-svelte";

  const regions = [
    { value: "amsterdam", label: "Amsterdam" },
    { value: "frankfurt", label: "Frankfurt" },
    { value: "helsinki", label: "Helsinki" },
    { value: "singapore", label: "Singapore" },
    { value: "sydney", label: "Sydney" },
    { value: "tokyo", label: "Tokyo" },
  ];
</script>

<CheckboxGroup name="regions" label="Regions" minColumnWidth="8rem" options={regions} />
