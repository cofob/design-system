<script lang="ts">
  import {
    Button,
    Drawer,
    EmptyState,
    List,
    Stack,
    Text,
    toast,
    type ListItem,
  } from "@cofob/design-system-svelte";
  import { workspace } from "$lib/store.svelte";
  import { formatDateTime } from "$lib/time";
  import type { Note } from "$lib/types";
  import RichText from "./RichText.svelte";

  let {
    note,
    open = $bindable(),
    onRestore,
  }: { note: Note; open: boolean; onRestore: () => void } = $props();

  let selected = $state<string>();
  const version = $derived(note.versions.find(({ id }) => id === selected));

  function restore(id: string) {
    workspace.restoreVersion(note.id, id);
    onRestore();
  }

  function restoreWithUndo(id: string) {
    restore(id);
    const [replaced] = note.versions;
    open = false;
    toast({ title: "Version restored", action: { label: "Undo", onClick: () => restore(replaced.id) } });
  }
</script>

{#snippet show({ id }: ListItem)}
  <Button size="sm" variant="secondary" aria-pressed={selected === id} onclick={() => (selected = id)}
    >Show</Button
  >
{/snippet}

<Drawer bind:open title="Versions" onOpenChange={() => (selected = undefined)}>
  {#if note.versions.length === 0}
    <EmptyState
      title="No older versions"
      description="A change adds a version if the last change was more than five minutes ago."
    />
  {:else}
    <Stack gap="lg">
      <List
        items={note.versions.map(({ id, at, author, title }) => ({
          id,
          title: formatDateTime(at),
          description: `${workspace.person(author).name}: ${title}`,
          trailing: show,
        }))}
      />
      {#if version}
        <div>
          <Button size="sm" onclick={() => restoreWithUndo(version.id)}>Restore this version</Button>
        </div>
        <RichText source={version.body} size="full" headingOffset={1} />
      {:else}
        <Text tone="muted">Select a version to read it.</Text>
      {/if}
    </Stack>
  {/if}
</Drawer>
