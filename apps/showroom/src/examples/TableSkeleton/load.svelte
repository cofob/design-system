<script lang="ts">
  import { Button, Stack, Table, TableSkeleton } from "@cofob/design-system-svelte";

  let loading = $state(true);
</script>

<Stack gap="sm" align="start">
  <Table label="Invoices" minWidth="20rem">
    <thead><tr><th scope="col">Invoice</th><th scope="col" data-numeric>Total</th></tr></thead>
    {#if loading}
      <TableSkeleton columns={2} rows={2} label="Loading invoices" />
    {:else}
      <tbody
        ><tr><th scope="row">June</th><td data-numeric>€16</td></tr>
        <tr><th scope="row">July</th><td data-numeric>€18</td></tr></tbody
      >
    {/if}
  </Table>
  <Button size="sm" variant="secondary" onclick={() => (loading = !loading)}
    >{loading ? "Show data" : "Show loading"}</Button
  >
</Stack>
