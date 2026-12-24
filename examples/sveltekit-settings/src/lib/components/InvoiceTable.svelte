<script lang="ts">
  import { resolve } from "$app/paths";
  import { formatPrice } from "$lib/format";
  import { formatDate } from "@cofob/design-system-css";
  import { Badge, Link, Table } from "@cofob/design-system-svelte";

  interface Invoice {
    id: string;
    date: string;
    status: string;
    total: number;
  }

  let { invoices }: { invoices: readonly Invoice[] } = $props();
</script>

<Table label="Invoices" minWidth="28rem" striped={false} headerTone="muted">
  <thead>
    <tr>
      <th scope="col">Number</th>
      <th scope="col">Date</th>
      <th scope="col">Status</th>
      <th scope="col" data-numeric>Total</th>
    </tr>
  </thead>
  <tbody>
    {#each invoices as invoice (invoice.id)}
      <tr>
        <th scope="row"><Link href={resolve(`/billing/invoices/${invoice.id}/`)}>{invoice.id}</Link></th>
        <td>{formatDate(invoice.date)}</td>
        <td><Badge tone={invoice.status === "Paid" ? "success" : "neutral"}>{invoice.status}</Badge></td>
        <td data-numeric>{formatPrice(invoice.total)}</td>
      </tr>
    {/each}
  </tbody>
</Table>
