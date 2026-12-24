<script lang="ts">
  import { Board } from "@cofob/design-system-svelte";

  const columns = [
    { id: "monday", label: "Monday", items: [{ id: "soup", label: "Soup" }] },
    { id: "tuesday", label: "Tuesday", items: [{ id: "pasta", label: "Pasta" }] },
  ];
</script>

<Board {columns}>
  {#snippet children(meal)}{meal.label}{/snippet}
</Board>
