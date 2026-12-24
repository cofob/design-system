<script lang="ts">
  import { resolve } from "$app/paths";
  import Page from "$lib/components/Page.svelte";
  import { enhanced } from "$lib/enhanced.svelte";
  import { formatPrice } from "$lib/format";
  import { formatDate } from "@cofob/design-system-css";
  import { Button, DescriptionList, Grid, Table } from "@cofob/design-system-svelte";

  let { data } = $props();
</script>

{#snippet seller()}Harbor Maps<br />Kajakatan 3<br />10120 Tallinn<br />Estonia{/snippet}
{#snippet buyer()}
  {data.address.name}<br />{data.address.street}<br />{data.address.postalCode}
  {data.address.city}<br />{data.address.country}
  {#if data.address.vatId}<br />VAT ID {data.address.vatId}{/if}
{/snippet}

<Page title={`Invoice ${data.invoice.id}`} parents={[{ label: "Billing", href: resolve("/billing/") }]}>
  <Grid minColumnWidth="34rem" gap="xl" align="start">
    <Grid minColumnWidth="12rem" gap="lg">
      <DescriptionList items={[{ term: "From", description: seller }]} />
      <DescriptionList items={[{ term: "To", description: buyer }]} />
      <DescriptionList
        items={[
          { term: "Date", description: formatDate(data.invoice.date) },
          { term: "Status", description: data.invoice.status },
        ]}
      />
    </Grid>

    <Table label="Items" minWidth="16rem" striped={false} headerTone="muted">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col" data-numeric>Amount</th>
        </tr>
      </thead>
      <tbody>
        {#each data.invoice.lines as line (line.text)}
          <tr>
            <th scope="row">{line.text}</th>
            <td data-numeric>{formatPrice(line.amount)}</td>
          </tr>
        {/each}
        <tr>
          <th scope="row">Total with VAT</th>
          <td data-numeric><strong>{formatPrice(data.total)}</strong></td>
        </tr>
      </tbody>
    </Table>
  </Grid>
  {#if enhanced.current}
    <div class="cf-screen-only"><Button variant="secondary" onclick={() => print()}>Print</Button></div>
  {/if}
</Page>
