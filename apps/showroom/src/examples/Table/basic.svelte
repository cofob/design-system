<script lang="ts">
  import { Table } from "@cofob/design-system-svelte";

  const packages = [
    { name: "CSS", size: "18 KB" },
    { name: "React", size: "24 KB" },
    { name: "Svelte", size: "21 KB" },
  ];
</script>

<Table label="Package sizes">
  <thead>
    <tr>
      <th scope="col">Package</th>
      <th scope="col">Size</th>
    </tr>
  </thead>
  <tbody>
    {#each packages as item (item.name)}
      <tr>
        <th scope="row">{item.name}</th>
        <td>{item.size}</td>
      </tr>
    {/each}
  </tbody>
</Table>
