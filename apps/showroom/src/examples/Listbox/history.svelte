<script lang="ts">
  import { Listbox } from "@cofob/design-system-svelte";

  const steps = [
    { id: "4", label: "Delete lamp", trailing: "14:06" },
    { id: "3", label: "Change color", trailing: "14:05" },
    { id: "2", label: "Add lamp", trailing: "14:02" },
    { id: "1", label: "Open scene", trailing: "14:00" },
  ];

  let value = $state<readonly string[]>(["2"]);
  const current = $derived(steps.findIndex(({ id }) => value.includes(id)));
</script>

<Listbox
  label="History"
  {value}
  onValueChange={(next) => (value = next)}
  items={steps.map((step, index) => ({ ...step, muted: index < current }))}
/>
