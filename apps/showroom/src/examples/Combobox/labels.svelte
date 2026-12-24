<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const colors = [
    { value: "rot", label: "Rot" },
    { value: "blau", label: "Blau" },
    { value: "gelb", label: "Gelb" },
  ];
</script>

<Combobox
  lang="de"
  label="Farben"
  options={colors}
  defaultValue={["rot"]}
  multiple
  clearable
  noResultsLabel="Keine Treffer"
  labels={{
    clear: "Löschen",
    results: (count) => `${count} Treffer`,
    remove: (label) => `${label} entfernen`,
    added: (label) => `${label} hinzugefügt`,
    removed: (label) => `${label} entfernt`,
  }}
/>
