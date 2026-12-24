<script lang="ts">
  import { Button, Stack, Tree } from "@cofob/design-system-svelte";

  const regions = [
    {
      id: "europe",
      label: "Europe",
      children: [
        { id: "frankfurt", label: "Frankfurt" },
        { id: "paris", label: "Paris" },
      ],
    },
    { id: "asia", label: "Asia", children: [{ id: "tokyo", label: "Tokyo" }] },
  ];

  let expanded = $state<readonly string[]>([]);
  const allOpen = $derived(expanded.length === regions.length);
</script>

<Stack gap="sm" align="start">
  <Button
    variant="secondary"
    size="sm"
    onclick={() => (expanded = allOpen ? [] : regions.map(({ id }) => id))}
  >
    {allOpen ? "Close all" : "Open all"}
  </Button>
  <Tree label="Regions" items={regions} {expanded} onExpandedChange={(next) => (expanded = next)} />
</Stack>
