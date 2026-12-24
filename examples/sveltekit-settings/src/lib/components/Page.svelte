<script lang="ts">
  import { Breadcrumbs, Heading, Stack } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";

  interface Props {
    title: string;
    /** Pages above this one. */
    parents?: { label: string; href: string }[];
    children: Snippet;
  }

  let { title, parents = [], children }: Props = $props();
</script>

<svelte:head>
  <title>{title} - Account</title>
</svelte:head>

<Stack gap="xl">
  <Stack gap="sm">
    {#if parents.length > 0}
      <Breadcrumbs items={[...parents, { label: title }]} />
    {/if}
    <Heading level={1} size="xl">{title}</Heading>
  </Stack>
  {@render children()}
</Stack>
