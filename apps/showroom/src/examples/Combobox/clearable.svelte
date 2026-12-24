<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const sizes = [
    { value: "s", label: "Small" },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
  ];
</script>

<Combobox label="Size" options={sizes} defaultValue="m" clearable />
