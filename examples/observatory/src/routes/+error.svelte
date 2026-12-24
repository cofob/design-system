<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { Container, Heading, Link, Section, Stack, Text } from "@cofob/design-system-svelte";
</script>

<svelte:head>
  <title>{page.status} — Stang Fell Observatory</title>
</svelte:head>

<Container>
  <Section spacing="lg">
    <Stack gap="sm">
      <Heading level={1}>{page.status}</Heading>
      <Text>{page.status === 404 ? "Page not found." : page.error?.message}</Text>
      <Link href={resolve("/")}>Sky</Link>
    </Stack>
  </Section>
</Container>
