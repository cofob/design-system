<script lang="ts">
  import { Container, SearchResultCard, Stack, TextField } from "@cofob/design-system-svelte";

  const posts = [
    { href: "/blog/backups/", title: "How I test backups" },
    { href: "/blog/fonts/", title: "How to subset a font" },
  ];
  let query = $state("font");
  const results = $derived(
    posts.filter((post) => post.title.toLowerCase().includes(query.trim().toLowerCase())),
  );
</script>

<Container size="narrow"
  ><Stack>
    <TextField label="Search" type="search" bind:value={query} />
    {#each results as post (post.href)}
      <SearchResultCard result={post} {query} />
    {/each}
  </Stack></Container
>
