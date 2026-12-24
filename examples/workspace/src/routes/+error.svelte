<script lang="ts">
  import { page } from "$app/state";
  import { EmptyState, Heading, Link } from "@cofob/design-system-svelte";
  import { url } from "$lib/references";
</script>

<svelte:head><title>Page not found — Weather station</title></svelte:head>

<div class="page">
  <Heading level={1} size="xl">{page.status === 404 ? "Page not found" : "Error"}</Heading>
  <EmptyState title={page.error?.message ?? "Unknown error"}>
    {#snippet action()}<Link href={url("/")}>Today</Link>{/snippet}
  </EmptyState>
</div>
