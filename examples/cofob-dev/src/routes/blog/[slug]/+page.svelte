<script lang="ts">
  import { resolve } from "$app/paths";
  import type { Post } from "$lib/posts";
  import PostTags from "$lib/PostTags.svelte";
  import {
    Container,
    Heading,
    Inline,
    Link,
    PageLinks,
    Prose,
    Section,
    Separator,
    Split,
    Stack,
    TableOfContents,
    Text,
  } from "@cofob/design-system-svelte";

  let { data } = $props();

  const linkTo = (label: string, post?: Post) => post && { href: post.href, title: post.title, label };
</script>

<svelte:head>
  <title>{data.post.title} — cofob.dev</title>
  <meta name="description" content={data.post.description} />
</svelte:head>

{#snippet contents()}
  <!-- A new post has new headings, and the component looks for them once. -->
  {#key data.post.slug}
    <TableOfContents items={data.post.contents} />
  {/key}
{/snippet}

<Container>
  <Section>
    <Split side={contents} sidePosition="end" sideWidth="13rem" narrowSide="hidden" sticky>
      <article>
        <Stack gap="lg">
          <Stack>
            <Link class="cf-screen-only" href={resolve("/blog/")} underline="hover">← All posts</Link>
            <Heading level={1} size="2xl">{data.post.title}</Heading>
            <Text size="lg" tone="muted">{data.post.description}</Text>
            <Inline gap="sm">
              <Text as="span" size="sm" tone="muted">
                <time datetime={data.post.publishedAt}>{data.post.published}</time>
              </Text>
              <PostTags tags={data.post.tags} />
            </Inline>
          </Stack>
          <Prose size="default" readableText><data.Content /></Prose>
          <Separator class="cf-screen-only" />
          <PageLinks
            label="More posts"
            previous={linkTo("Newer post", data.newer)}
            next={linkTo("Older post", data.older)}
          />
        </Stack>
      </article>
    </Split>
  </Section>
</Container>
