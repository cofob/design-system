<script lang="ts">
  import { resolve } from "$app/paths";
  import Page from "$lib/components/Page.svelte";
  import PlanPreview from "$lib/components/PlanPreview.svelte";
  import { enhanced } from "$lib/enhanced.svelte";
  import { formatPrice } from "$lib/format";
  import { createForm } from "$lib/forms.svelte";
  import { plans, type Interval } from "$lib/pricing";
  import { formatNumber } from "@cofob/design-system-css";
  import {
    Button,
    Form,
    Grid,
    Inline,
    NumberField,
    RadioGroup,
    SegmentedControl,
    Split,
    Stack,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const values = $derived(form?.values ?? data.choice);
  let plan = $derived(values.plan);
  let interval = $derived<Interval>(values.interval);
  let seats = $derived<number | null>(values.seats);

  const options = $derived(
    plans.map(({ id, name, prices, limits }) => ({
      value: id,
      label: `${name}, ${formatPrice(prices[interval])} per seat and ${interval}`,
      description: `Up to ${limits.seats} ${limits.seats === 1 ? "seat" : "seats"}, ${formatNumber(limits.storageGb)} GB, ${formatNumber(limits.requests)} API requests per month`,
    })),
  );

  const planForm = createForm();
</script>

<Page title="Change the plan" parents={[{ label: "Billing", href: resolve("/billing/") }]}>
  <Form method="POST" novalidate errors={form?.errors} pending={planForm.pending} {@attach planForm.attach}>
    <Split sidePosition="end" sideWidth="max(20rem, 40%)" gap="xl">
      {#snippet side()}
        <PlanPreview
          current={data.subscription}
          choice={{ plan, interval, seats: seats ?? 0 }}
          balance={data.balance}
          now={data.now}
        />
      {/snippet}
      <Stack>
        <SegmentedControl
          label="Payment"
          name="interval"
          options={[
            { value: "month", label: "Monthly" },
            { value: "year", label: "Yearly" },
          ]}
          value={interval}
          onValueChange={(value) => (interval = value as Interval)}
        />
        <RadioGroup label="Plan" name="plan" {options} bind:value={plan} />
        <Grid columns={3} minColumnWidth="10rem"
          ><NumberField
            label="Seats"
            name="seats"
            min={1}
            max={200}
            description="One seat for each person"
            bind:value={seats}
          /></Grid
        >
        <Inline>
          <Button type="submit" loading={planForm.pending}>Change plan</Button>
          {#if !enhanced.current}
            <Button type="submit" formmethod="get" variant="secondary">Update the price</Button>
          {/if}
        </Inline>
      </Stack>
    </Split>
  </Form>
</Page>
