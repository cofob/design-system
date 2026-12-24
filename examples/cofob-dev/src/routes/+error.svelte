<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { BlueLine, Container, Heading, Link, Section, Stack, Text } from "@cofob/design-system-svelte";
</script>

<svelte:head>
  <title>{page.status} — cofob.dev</title>
</svelte:head>

<Container>
  <Section data-spacing="lg">
    <Stack align="center" gap="sm">
      <Heading level={1} size="2xl"><BlueLine>{page.status}</BlueLine></Heading>
      <Text size="lg" tone="muted">{page.status === 404 ? "Page not found." : page.error?.message}</Text>
      <Link href={resolve("/")}>Home</Link>
    </Stack>
  </Section>
</Container>
