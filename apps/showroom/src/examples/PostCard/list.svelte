<script lang="ts">
  import { Container, Heading, PostCard, Stack } from "@cofob/design-system-svelte";

  const posts = [
    {
      href: "/blog/backups/",
      title: "How I test backups",
      published: "2 July 2026",
      publishedAt: "2026-07-02",
    },
    {
      href: "/blog/fonts/",
      title: "How to subset a font",
      published: "8 June 2026",
      publishedAt: "2026-06-08",
    },
  ];
</script>

<Container size="narrow"
  ><Stack>
    <Heading level={2}>Recent posts</Heading>
    {#each posts as post (post.href)}
      <PostCard {post} headingLevel={3} />
    {/each}
  </Stack></Container
>
