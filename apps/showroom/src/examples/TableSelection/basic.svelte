<script lang="ts">
  import { Table, TableCheckbox, TableSelection } from "@cofob/design-system-svelte";

  const files = ["notes.md", "photo.jpg", "report.pdf"];
</script>

<TableSelection rows={files} defaultValue={["photo.jpg"]}>
  <Table label="Files" minWidth="20rem">
    <thead>
      <tr>
        <th scope="col"><TableCheckbox label="Select all files" /></th>
        <th scope="col">Name</th>
      </tr>
    </thead>
    <tbody>
      {#each files as file (file)}
        <tr><td><TableCheckbox value={file} label={`Select ${file}`} /></td><th scope="row">{file}</th></tr>
      {/each}
    </tbody>
  </Table>
</TableSelection>
