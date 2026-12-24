<script lang="ts">
  import { Table, TableSortHeader } from "@cofob/design-system-svelte";
  import type { TableSort } from "@cofob/design-system-svelte";

  const files = [
    { name: "notes.md", size: 12 },
    { name: "photo.jpg", size: 840 },
    { name: "report.pdf", size: 310 },
  ];

  let rows = $state(files);

  function sortFiles({ column, direction }: TableSort) {
    const order = direction === "ascending" ? 1 : -1;
    return files.toSorted(
      (a, b) => order * (column === "size" ? a.size - b.size : a.name.localeCompare(b.name)),
    );
  }
</script>

<Table
  label="Files"
  minWidth="20rem"
  defaultSort={{ column: "name", direction: "ascending" }}
  onSortChange={(sort) => (rows = sortFiles(sort))}
>
  <thead>
    <tr>
      <TableSortHeader column="name">Name</TableSortHeader>
      <TableSortHeader column="size" data-numeric>Size</TableSortHeader>
    </tr>
  </thead>
  <tbody>
    {#each rows as file (file.name)}
      <tr><th scope="row">{file.name}</th><td data-numeric>{file.size} KB</td></tr>
    {/each}
  </tbody>
</Table>
