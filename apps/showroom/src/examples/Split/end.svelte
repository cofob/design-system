<script lang="ts">
  import { Card, DescriptionList, Split } from "@cofob/design-system-svelte";

  const details = [
    { term: "Customer", description: "Anna Berg" },
    { term: "Total", description: "€48" },
  ];
</script>

<Split sidePosition="end" sideWidth="16rem">
  {#snippet side()}<DescriptionList items={details} />{/snippet}
  <Card>Two books and a notebook.</Card>
</Split>
