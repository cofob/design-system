<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { posts, tagHref, tags } from "$lib/posts";
  import {
    BlueLine,
    Container,
    EmptyState,
    Heading,
    Inline,
    Link,
    PostCard,
    SearchField,
    SearchResultCard,
    Section,
    Stack,
    Tag,
    Text,
  } from "@cofob/design-system-svelte";

  let query = $state("");
  let selectedTag = $state("");

  // The page is prerendered without a query string, so the tag is read in the browser.
  afterNavigate(({ to }) => (selectedTag = to?.url.searchParams.get("tag") ?? ""));

  const search = $derived(query.trim().toLowerCase());
  const results = $derived(
    posts.filter(
      (post) =>
        (!selectedTag || post.tags.includes(selectedTag)) &&
        [post.title, post.description ?? "", ...post.tags].some((text) =>
          text.toLowerCase().includes(search),
        ),
    ),
  );
</script>

<svelte:head>
  <title>Blog — cofob.dev</title>
  <meta name="description" content="Writing and notes from cofob." />
</svelte:head>

{#snippet tagLink(label: string, tag: string)}
  <a
    class="cf-link"
    data-underline="none"
    href={tag ? tagHref(tag) : resolve("/blog/")}
    aria-current={selectedTag === tag ? "page" : undefined}
  >
    <Tag tone={selectedTag === tag ? "accent" : "neutral"}>{label}</Tag>
  </a>
{/snippet}

<Container>
  <Section>
    <Stack gap="lg">
      <Stack align="center" gap="sm">
        <Heading level={1} size="2xl"><BlueLine>Blog</BlueLine></Heading>
        <Text size="lg" tone="muted">Writing and notes from cofob.</Text>
      </Stack>

      <Stack>
        <SearchField label="Search posts" bind:value={query} autocomplete="off" />
        <nav aria-label="Filter posts by tag">
          <Inline gap="sm">
            {@render tagLink("All", "")}
            {#each tags as tag (tag)}{@render tagLink(tag, tag)}{/each}
            <Link href={resolve("/blog/tags/")} underline="hover">Posts by tag</Link>
          </Inline>
        </nav>
      </Stack>

      <Stack>
        <Text size="sm" tone="muted" role="status">
          {results.length}
          {results.length === 1 ? "post" : "posts"}
        </Text>
        {#each results as post (post.slug)}
          {#if search}
            <SearchResultCard result={post} query={search} />
          {:else}
            <PostCard {post} />
          {/if}
        {:else}
          <EmptyState title="No posts found" />
        {/each}
      </Stack>
    </Stack>
  </Section>
</Container>
