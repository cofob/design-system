<script lang="ts">
  import { Badge, IconButton, Table } from "@cofob/design-system-svelte";
  import { Trash2 } from "@lucide/svelte";
</script>

<Table label="Deployments" verticalAlign="middle">
  <thead>
    <tr>
      <th scope="col">Branch</th>
      <th scope="col">Status</th>
      <th scope="col">Actions</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">main</th>
      <td><Badge tone="success">Live</Badge></td>
      <td>
        <IconButton size="sm" variant="ghost" label="Delete main"><Trash2 aria-hidden="true" /></IconButton>
      </td>
    </tr>
    <tr>
      <th scope="row">search</th>
      <td><Badge tone="danger">Failed</Badge></td>
      <td>
        <IconButton size="sm" variant="ghost" label="Delete search"><Trash2 aria-hidden="true" /></IconButton>
      </td>
    </tr>
  </tbody>
</Table>
