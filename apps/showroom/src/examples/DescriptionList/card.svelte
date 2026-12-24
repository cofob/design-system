<script lang="ts">
  import { Badge, Card, DescriptionList } from "@cofob/design-system-svelte";
</script>

{#snippet plan()}<Badge tone="accent">Pro</Badge>{/snippet}

<Card>
  <DescriptionList
    items={[
      { term: "Plan", description: plan },
      { term: "Renews", description: "1 August" },
      { term: "Price", description: "€12 per month" },
    ]}
    layout="side-by-side"
    divided
  />
</Card>
