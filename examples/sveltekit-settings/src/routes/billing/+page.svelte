<script lang="ts">
  import { resolve } from "$app/paths";
  import AddressFields from "$lib/components/AddressFields.svelte";
  import InvoiceTable from "$lib/components/InvoiceTable.svelte";
  import Page from "$lib/components/Page.svelte";
  import { formatPrice } from "$lib/format";
  import { createForm } from "$lib/forms.svelte";
  import { trackUnsaved } from "$lib/unsaved.svelte";
  import { formatDate, formatNumber } from "@cofob/design-system-css";
  import {
    Button,
    DescriptionList,
    Form,
    Grid,
    Link,
    Meter,
    Pagination,
    Section,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const seats = $derived(data.subscription.seats);
  const usage = $derived([
    { label: "Seats", value: data.usage.seats, max: seats, unit: "" },
    { label: "Storage", value: data.usage.storageGb, max: data.plan.limits.storageGb, unit: " GB" },
    {
      label: "API requests this month",
      value: data.usage.requests,
      max: data.plan.limits.requests,
      unit: "",
    },
  ]);

  const unsaved = trackUnsaved();
  const addressForm = createForm({ onSaved: unsaved.reset });
</script>

<Page title="Billing">
  <Grid minColumnWidth="34rem" gap="xl" align="start"
    ><Stack gap="xl">
      <Section layout="side-by-side" titleSize="md" title="Plan">
        <Stack>
          <DescriptionList
            divided
            layout="side-by-side"
            items={[
              { term: "Plan", description: `${data.plan.name}, ${seats} ${seats === 1 ? "seat" : "seats"}` },
              {
                term: "Price",
                description: `${formatPrice(data.price)} per ${data.subscription.interval}`,
              },
              ...(data.price > 0 ? [{ term: "Next payment", description: formatDate(data.periodEnd) }] : []),
              ...(data.balance > 0 ? [{ term: "Credit", description: formatPrice(data.balance) }] : []),
            ]}
          />
          <Text><Link href={resolve("/billing/plan/")}>Change the plan</Link></Text>
        </Stack>
      </Section>
      <Section layout="side-by-side" titleSize="md" title="Usage" description="The marks are at 75% and 90%.">
        <Stack gap="lg">
          {#each usage as { label, value, max, unit } (label)}
            <Meter
              {label}
              {value}
              {max}
              low={max * 0.75}
              high={max * 0.9}
              optimum={0}
              valueLabel={`${formatNumber(value)} of ${formatNumber(max)}${unit}`}
            />
          {/each}
        </Stack>
      </Section>
      <Section
        layout="side-by-side"
        titleSize="md"
        title="Address"
        description="This address is on your invoices."
      >
        <Form
          method="POST"
          action="?/address"
          novalidate
          errors={form?.errors}
          pending={addressForm.pending}
          {@attach addressForm.attach}
          {@attach unsaved.attach}
        >
          <AddressFields address={form?.values ?? data.address} countries={data.countries} />
          <Button type="submit" loading={addressForm.pending}>Save address</Button>
        </Form>
      </Section>
    </Stack>
    <Section layout="side-by-side" titleSize="md" title="Invoices">
      <Stack>
        <InvoiceTable invoices={data.invoices} />
        <div data-sveltekit-noscroll data-sveltekit-keepfocus>
          <Pagination
            label="Invoice pages"
            page={data.page}
            totalPages={data.totalPages}
            getHref={(page) => `?page=${page}`}
          />
        </div>
      </Stack>
    </Section>
  </Grid>
</Page>
