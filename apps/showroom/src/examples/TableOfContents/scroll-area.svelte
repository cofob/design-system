<script lang="ts">
  import { Grid, Prose, Stack, TableOfContents, Text } from "@cofob/design-system-svelte";

  const items = [
    { id: "delivery", label: "Delivery" },
    { id: "returns", label: "Returns" },
    { id: "warranty", label: "Warranty" },
  ];

  let section = $state<string | null>(null);
</script>

<Grid columns={2}>
  <Stack gap="sm">
    <TableOfContents label="Terms" {items} activeId={section} onActiveChange={(id) => (section = id)} />
    <Text>Section: {section ?? "none"}</Text>
  </Stack>
  <Prose role="region" aria-label="Terms" tabindex={0} style="block-size: 12rem; overflow-y: auto">
    <h3 id="delivery">Delivery</h3>
    <p>Orders leave the next day.</p>
    <h3 id="returns">Returns</h3>
    <p>You have 30 days.</p>
    <h3 id="warranty">Warranty</h3>
    <p>It lasts two years.</p>
  </Prose>
</Grid>
