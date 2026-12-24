<script lang="ts">
  import { type ListItem, Heading, List, Panel, Stack, Text } from "@cofob/design-system-svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import { statusLabel } from "$lib/tasks";
  import { formatDateTime } from "$lib/time";
  import type { Channel } from "$lib/types";
  import DueDate from "./DueDate.svelte";
  import FileIcon from "./FileIcon.svelte";
  import Presence from "./Presence.svelte";

  let { channel }: { channel: Channel } = $props();

  const messages = $derived(workspace.inChannel(channel.id));
  const people = $derived(
    [...new Set(messages.map(({ author }) => author))].map((id) => workspace.person(id)),
  );
  const files = $derived(
    messages
      .flatMap(({ files: ids = [] }) => ids)
      .toReversed()
      .flatMap((id) => workspace.file(id) ?? []),
  );
  const notes = $derived(
    workspace.notes.filter(({ id }) => messages.some(({ text }) => text.includes(`(#note/${id})`))),
  );
  const tasks = $derived(workspace.tasks.filter((task) => messages.some(({ id }) => id === task.message)));
</script>

{#snippet presence({ id }: ListItem)}<Presence presence={workspace.person(id).presence} />{/snippet}
{#snippet icon({ id }: ListItem)}<FileIcon kind={workspace.file(id)?.kind ?? "text"} />{/snippet}
{#snippet due({ id }: ListItem)}
  {@const task = workspace.task(id)}
  {#if task}<DueDate {task} />{/if}
{/snippet}

<Panel aria-label="About the channel">
  <Stack gap="lg">
    <section>
      <Heading level={2} size="sm">People</Heading>
      <List
        items={people.map(({ id, name, role }) => ({
          id,
          title: name,
          description: role,
          trailing: presence,
        }))}
      />
    </section>
    <section>
      <Heading level={2} size="sm">Files</Heading>
      {#if files.length > 0}
        <List
          items={files.map(({ id, name, at }) => ({
            id,
            title: name,
            description: formatDateTime(at),
            leading: icon,
            href: url(paths.file(id)),
          }))}
        />
      {:else}
        <Text tone="muted">No files</Text>
      {/if}
    </section>
    <section>
      <Heading level={2} size="sm">Tasks from messages</Heading>
      {#if tasks.length > 0}
        <List
          items={tasks.map(({ id, title, status }) => ({
            id,
            title,
            description: statusLabel(status),
            trailing: due,
            href: url(paths.task(id)),
          }))}
        />
      {:else}
        <Text tone="muted">No tasks</Text>
      {/if}
    </section>
    <section>
      <Heading level={2} size="sm">Notes</Heading>
      {#if notes.length > 0}
        <List
          items={notes.map(({ id, title, author }) => ({
            id,
            title: title || "Note without a title",
            description: workspace.person(author).name,
            href: url(paths.note(id)),
          }))}
        />
      {:else}
        <Text tone="muted">No notes</Text>
      {/if}
    </section>
  </Stack>
</Panel>
