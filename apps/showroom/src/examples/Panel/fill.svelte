<script lang="ts">
  import { Panel, Table } from "@cofob/design-system-svelte";

  const orders = [1041, 1042, 1043, 1044, 1045, 1046, 1047, 1048];
</script>

<div style="block-size: 14rem">
  <Panel title="Orders" padding="none" scrollable={false}>
    <Table maxHeight="100%" label="Orders">
      <thead>
        <tr>
          <th scope="col">Number</th>
          <th scope="col">State</th>
        </tr>
      </thead>
      <tbody>
        {#each orders as order (order)}
          <tr>
            <td>{order}</td>
            <td>Paid</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  </Panel>
</div>
