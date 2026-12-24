<script lang="ts">
  import { Accordion, Kbd, Link, Text } from "@cofob/design-system-svelte";

  const help = [
    { id: "search", heading: "Search" },
    { id: "contact", heading: "Contact" },
  ];
</script>

<Accordion items={help} defaultValue={["search"]}>
  {#snippet children(item)}
    {#if item.id === "search"}
      <Text>Press <Kbd>/</Kbd> to search.</Text>
    {:else}
      <Link href="/contact/">Send a message</Link>
    {/if}
  {/snippet}
</Accordion>
