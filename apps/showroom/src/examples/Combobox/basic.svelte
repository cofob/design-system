<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const frameworks = [
    { value: "astro", label: "Astro" },
    { value: "react", label: "React" },
    { value: "svelte", label: "Svelte" },
  ];
</script>

<Combobox label="Framework" placeholder="Search frameworks" options={frameworks} />
