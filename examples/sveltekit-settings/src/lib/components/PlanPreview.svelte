<script lang="ts">
  import { formatPrice } from "$lib/format";
  import { getPlan, getPrice, previewChange, type Subscription } from "$lib/pricing";
  import { formatDate } from "@cofob/design-system-css";
  import { Card, DescriptionList, Heading, Stack, Text } from "@cofob/design-system-svelte";

  interface Props {
    current: Subscription;
    choice: Omit<Subscription, "startedAt">;
    balance: number;
    now: number;
  }

  let { current, choice, balance, now }: Props = $props();

  const preview = $derived(previewChange(current, choice, balance, now));
  const unchanged = $derived(
    choice.plan === current.plan && choice.interval === current.interval && choice.seats === current.seats,
  );
  const items = $derived([
    {
      term: getPlan(choice.plan)?.name ?? "",
      detail: `${choice.seats} ${choice.seats === 1 ? "seat" : "seats"}`,
      description: formatPrice(preview.price),
    },
    {
      term: "Credit",
      detail: `${preview.unusedDays} unused days`,
      description: formatPrice(-preview.credit),
    },
    ...(balance > 0 ? [{ term: "Credit of the account", description: formatPrice(-balance) }] : []),
    { term: "Due today", description: formatPrice(preview.dueToday), total: true },
    ...(preview.balance > 0 ? [{ term: "Credit for later", description: formatPrice(preview.balance) }] : []),
  ]);
</script>

<Card>
  <Stack>
    <Heading level={2} size="md">Price</Heading>
    <!-- The region is polite, so a screen reader reads the new price after a change. -->
    <div aria-live="polite">
      {#if unchanged}
        <Text>
          This is your current plan. It costs {formatPrice(getPrice(current))} per {current.interval}.
        </Text>
      {:else}
        <Stack>
          <DescriptionList layout="side-by-side" align="end" {items} />
          {#if preview.price > 0}
            <Text size="sm" tone="muted">
              Next payment: {formatPrice(preview.price)} on {formatDate(preview.nextPayment)}
            </Text>
          {/if}
        </Stack>
      {/if}
    </div>
  </Stack>
</Card>
