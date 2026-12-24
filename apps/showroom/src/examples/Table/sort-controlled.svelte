<script lang="ts">
  import { Button, Stack, Table, TableSortHeader } from "@cofob/design-system-svelte";
  import type { TableSort } from "@cofob/design-system-svelte";

  const queue = [
    { name: "Import", minutes: 4 },
    { name: "Backup", minutes: 12 },
    { name: "Report", minutes: 1 },
  ];
  let sort = $state<TableSort | null>(null);
  const order = $derived(sort?.direction === "descending" ? -1 : 1);
  const rows = $derived(sort ? queue.toSorted((a, b) => order * (a.minutes - b.minutes)) : queue);
</script>

<Stack gap="sm" align="start">
  <Table label="Queue" minWidth="20rem" bind:sort>
    <thead>
      <tr
        ><th scope="col">Task</th><TableSortHeader column="minutes" data-numeric>Minutes</TableSortHeader></tr
      >
    </thead>
    <tbody>
      {#each rows as task (task.name)}
        <tr><th scope="row">{task.name}</th><td data-numeric>{task.minutes}</td></tr>
      {/each}
    </tbody>
  </Table>
  <Button size="sm" variant="secondary" onclick={() => (sort = null)}>Queue order</Button>
</Stack>
