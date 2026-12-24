<script lang="ts">
  import { Button, EmptyState, Stack, Text, TextField } from "@cofob/design-system-svelte";

  const notes = ["Reading list", "Release plan", "Travel"];
  let query = $state("Invoice");
  const results = $derived(notes.filter((note) => note.toLowerCase().includes(query.toLowerCase())));
</script>

<Stack gap="md">
  <TextField label="Search notes" bind:value={query} />
  {#each results as note (note)}
    <Text>{note}</Text>
  {:else}
    <EmptyState title="No results" description={`No note contains “${query}”.`}>
      {#snippet action()}
        <Button size="sm" variant="secondary" onclick={() => (query = "")}>Clear search</Button>
      {/snippet}
    </EmptyState>
  {/each}
</Stack>
