<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const offices = [
    { value: "tallinn", label: "Tallinn", group: "Europe" },
    { value: "berlin", label: "Berlin", group: "Europe" },
    { value: "tokyo", label: "Tokyo", group: "Asia" },
    { value: "seoul", label: "Seoul", group: "Asia" },
  ];
</script>

<Combobox label="Office" options={offices} />
