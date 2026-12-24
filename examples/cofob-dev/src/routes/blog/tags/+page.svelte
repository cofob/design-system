<script lang="ts">
  import { resolve } from "$app/paths";
  import { posts, tagHref, tags } from "$lib/posts";
  import { Container, Heading, Link, List, Section, Stack } from "@cofob/design-system-svelte";
</script>

<svelte:head>
  <title>Tags — cofob.dev</title>
  <meta name="description" content="All tags of the blog and their posts." />
</svelte:head>

<Container>
  <Section>
    <Stack gap="lg">
      <Stack>
        <Link href={resolve("/blog/")} underline="hover">← All posts</Link>
        <Heading level={1} size="2xl">Tags</Heading>
      </Stack>
      {#each tags as tag (tag)}
        <Stack gap="sm">
          <Heading level={2} size="lg"><Link href={tagHref(tag)} quiet underline="hover">{tag}</Link></Heading
          >
          <List
            aria-label={tag}
            items={posts
              .filter((post) => post.tags.includes(tag))
              .map(({ slug, title, href, published }) => ({ id: slug, title, href, trailing: published }))}
          />
        </Stack>
      {/each}
    </Stack>
  </Section>
</Container>
