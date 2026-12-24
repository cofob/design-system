<script lang="ts">
  import { Button, Inline, Table, TableCheckbox, TableSelection, Text } from "@cofob/design-system-svelte";

  let branches = $state(["search", "table", "upload"]);
  let selected = $state<string[]>([]);

  function remove() {
    branches = branches.filter((branch) => !selected.includes(branch));
    selected = [];
  }
</script>

<TableSelection
  rows={branches}
  value={selected}
  onValueChange={(next) => (selected = next)}
  selectedLabel="Branches selected"
>
  <Inline gap="sm">
    <Button size="sm" variant="danger" disabled={selected.length === 0} onclick={remove}>Delete</Button>
    <Text>{selected.length} selected</Text>
  </Inline>
  <Table label="Branches" minWidth="20rem">
    <thead>
      <tr>
        <th scope="col"><TableCheckbox label="Select all branches" /></th>
        <th scope="col">Name</th>
      </tr>
    </thead>
    <tbody>
      {#each branches as branch (branch)}
        <tr
          ><td><TableCheckbox value={branch} label={`Select ${branch}`} /></td><th scope="row">{branch}</th
          ></tr
        >
      {/each}
    </tbody>
  </Table>
</TableSelection>
