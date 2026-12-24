<script lang="ts">
  import { Table, TableCheckbox, TableSelection, TableSortHeader } from "../../src/lib/index.js";
  import type { TableSort } from "../../src/lib/index.js";

  let {
    sort,
    onSortChange,
    value,
    onValueChange,
  }: {
    sort?: TableSort | null;
    onSortChange?: (sort: TableSort) => void;
    value?: string[];
    onValueChange?: (value: string[]) => void;
  } = $props();
</script>

<form>
  <TableSelection rows={["a", "b"]} defaultValue={["b"]} {value} {onValueChange}>
    <Table label="Files" defaultSort={{ column: "name", direction: "ascending" }} {sort} {onSortChange}>
      <thead>
        <tr>
          <th scope="col"><TableCheckbox label="Select all" /></th>
          <TableSortHeader column="name">Name</TableSortHeader>
          <TableSortHeader column="size" data-numeric>Size</TableSortHeader>
        </tr>
      </thead>
      <tbody>
        {#each ["a", "b"] as id (id)}
          <tr><td><TableCheckbox name="file" value={id} label={`Select ${id}`} /></td></tr>
        {/each}
      </tbody>
    </Table>
  </TableSelection>
</form>
