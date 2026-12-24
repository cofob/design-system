<script lang="ts">
  import { resolve } from "$app/paths";
  import { parseFeed, type FeedEntry } from "$lib/feed";
  import { formatDate } from "@cofob/design-system-css";
  import {
    Alert,
    Button,
    Container,
    CopyButton,
    Heading,
    Inline,
    Link,
    List,
    Section,
    Skeleton,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";
  import { onMount } from "svelte";

  const address = resolve("/rss.xml");

  let entries = $state<FeedEntry[]>();
  let failed = $state(false);
  let absoluteAddress = $state<string>(address);

  async function load() {
    failed = false;
    try {
      const response = await fetch(address);
      if (!response.ok) throw new Error(`Status ${response.status}`);
      entries = parseFeed(await response.text());
    } catch {
      failed = true;
    }
  }

  onMount(() => {
    absoluteAddress = new URL(address, location.href).href;
    void load();
  });
</script>

<svelte:head>
  <title>RSS — cofob.dev</title>
  <meta name="description" content="Entries of the RSS feed of cofob.dev." />
</svelte:head>

<Container>
  <Section>
    <Stack gap="lg">
      <Stack gap="sm">
        <Heading level={1} size="2xl">RSS</Heading>
        <Text tone="muted">Add this address to a feed reader. The list below is read from the same file.</Text
        >
        <Inline gap="sm">
          <Link href={address}>{absoluteAddress}</Link>
          <CopyButton value={absoluteAddress} copyLabel="Copy address" size="sm" />
        </Inline>
      </Stack>

      {#if failed}
        <Alert tone="danger" title="Could not load the feed">
          <Button variant="secondary" size="sm" onclick={load}>Try again</Button>
        </Alert>
      {:else if entries}
        <List
          aria-label="Feed entries"
          items={entries.map(({ slug, title, description, published }) => ({
            id: slug,
            title,
            description,
            href: `${resolve("/blog/")}${slug}/`,
            trailing: formatDate(published, { dateStyle: "long" }),
          }))}
        />
      {:else}
        <Stack role="status" aria-label="Loading the feed">
          <Skeleton height="4rem" />
          <Skeleton height="4rem" />
        </Stack>
      {/if}
    </Stack>
  </Section>
</Container>
