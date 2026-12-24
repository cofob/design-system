<script lang="ts">
  import { resolve } from "$app/paths";
  import { posts } from "$lib/posts";
  import {
    BlueLine,
    Container,
    Heading,
    LatestPostCard,
    Link,
    Section,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";
</script>

<svelte:head>
  <title>cofob.dev</title>
  <meta name="description" content="cofob's personal website" />
</svelte:head>

<Container>
  <Section data-spacing="lg">
    <Stack align="center" gap="sm">
      <Heading level={1} size="2xl">Hi! I'm <BlueLine animate>cofob</BlueLine>.</Heading>
      <Text size="lg" tone="muted">Python developer.</Text>
    </Stack>
  </Section>
  <Section>
    <Stack gap="sm">
      <LatestPostCard post={posts[0]} />
      <Link href={resolve("/blog/")} underline="hover">All posts</Link>
    </Stack>
  </Section>
</Container>
