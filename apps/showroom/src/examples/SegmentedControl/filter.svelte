<script lang="ts">
  import { SegmentedControl, Stack } from "@cofob/design-system-svelte";

  const filters = [
    { value: "all", label: "All" },
    { value: "open", label: "Open" },
    { value: "done", label: "Done" },
  ];
  const tasks = [
    { title: "Update the menu", status: "open" },
    { title: "Order chairs", status: "done" },
  ];

  let filter = $state("all");
  const visible = $derived(tasks.filter((task) => filter === "all" || task.status === filter));
</script>

<Stack>
  <SegmentedControl label="Task status" labelHidden options={filters} bind:value={filter} />
  <ul>
    {#each visible as task (task.title)}
      <li>{task.title}</li>
    {/each}
  </ul>
</Stack>
