<script lang="ts">
  import { Table, TableSkeleton } from "@cofob/design-system-svelte";
</script>

<Table label="Files" minWidth="20rem">
  <thead><tr><th scope="col">Name</th><th scope="col" data-numeric>Size</th></tr></thead>
  <TableSkeleton columns={2} />
</Table>
