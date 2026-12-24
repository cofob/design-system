<script lang="ts">
  import { Button, EmptyState, Table, TableEmpty } from "@cofob/design-system-svelte";
</script>

<Table label="Users" minWidth="20rem">
  <thead><tr><th scope="col">Name</th><th scope="col">Role</th></tr></thead>
  <TableEmpty columns={2}>
    <EmptyState title="No users" description="Users that you invite appear here.">
      {#snippet action()}<Button>Invite user</Button>{/snippet}
    </EmptyState>
  </TableEmpty>
</Table>
