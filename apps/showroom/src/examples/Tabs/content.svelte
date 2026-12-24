<script lang="ts">
  import { Badge, Link, Tabs, Text } from "@cofob/design-system-svelte";

  const releases = [
    { id: "stable", label: "Stable" },
    { id: "beta", label: "Beta" },
  ];
</script>

<Tabs label="Releases" tabs={releases}>
  {#snippet children(tab)}
    {#if tab.id === "stable"}
      <Text>Version 2.4 <Badge tone="success">Supported</Badge></Text>
    {:else}
      <Link href="/releases/beta/">Read the beta notes</Link>
    {/if}
  {/snippet}
</Tabs>
