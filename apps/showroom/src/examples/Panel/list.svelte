<script lang="ts">
  import { List, Panel, SearchField, StatusBar } from "@cofob/design-system-svelte";

  const files = [
    "about.md",
    "blog.md",
    "contact.md",
    "index.md",
    "news.md",
    "photos.md",
    "projects.md",
    "uses.md",
  ];
  let query = $state("");
  const found = $derived(files.filter((file) => file.includes(query.toLowerCase())));
</script>

<div style="block-size: 14rem">
  <Panel aria-label="Pages">
    {#snippet toolbar()}
      <SearchField aria-label="Search pages" placeholder="Search pages" size="sm" bind:value={query} />
    {/snippet}
    <List variant="plain" items={found.map((file) => ({ id: file, title: file }))} />
    {#snippet footer()}<StatusBar>{found.length} pages</StatusBar>{/snippet}
  </Panel>
</div>
