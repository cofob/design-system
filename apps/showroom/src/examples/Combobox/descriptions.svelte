<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const licenses = [
    { value: "mit", label: "MIT", description: "Short and permissive" },
    { value: "apache", label: "Apache 2.0", description: "Permissive with a patent grant" },
    { value: "gpl", label: "GPL 3.0", description: "Not available for this project", disabled: true },
  ];
</script>

<Combobox label="License" options={licenses} defaultValue="mit" />
