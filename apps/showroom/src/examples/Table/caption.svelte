<script lang="ts">
  import { Table } from "@cofob/design-system-svelte";
</script>

<Table label="Invoice" caption="Invoice for June">
  <thead>
    <tr>
      <th scope="col">Item</th>
      <th scope="col">Price</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Storage</th>
      <td>€12</td>
    </tr>
    <tr>
      <th scope="row">Traffic</th>
      <td>€4</td>
    </tr>
  </tbody>
</Table>
