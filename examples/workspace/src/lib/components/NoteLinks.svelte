<script lang="ts">
  import { Heading, List, Text } from "@cofob/design-system-svelte";
  import { paths, toPlainText, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import { formatDateTime } from "$lib/time";
  import type { Note } from "$lib/types";

  let { note }: { note: Note } = $props();

  const reference = $derived(`(#note/${note.id})`);
  const messages = $derived(workspace.messages.filter(({ text }) => text.includes(reference)));
  const notes = $derived(workspace.notes.filter(({ body }) => body.includes(reference)));
  const files = $derived(
    workspace.files.filter(
      ({ id, name }) => note.body.includes(`(#file/${id})`) || note.body.includes(`/files/${name})`),
    ),
  );
</script>

<section>
  <Heading level={2} size="sm">Messages with this note</Heading>
  {#if messages.length > 0}
    <List
      items={messages.map(({ id, author, channel, text, at }) => ({
        id,
        title: toPlainText(text),
        description: `${workspace.person(author).name} in ${channel}, ${formatDateTime(at)}`,
        href: url(paths.message(channel, id)),
      }))}
    />
  {:else}
    <Text tone="muted">No messages</Text>
  {/if}
</section>
{#if notes.length > 0}
  <section>
    <Heading level={2} size="sm">Notes with a link to this note</Heading>
    <List items={notes.map(({ id, title }) => ({ id, title, href: url(paths.note(id)) }))} />
  </section>
{/if}
{#if files.length > 0}
  <section>
    <Heading level={2} size="sm">Files in this note</Heading>
    <List items={files.map(({ id, name }) => ({ id, title: name, href: url(paths.file(id)) }))} />
  </section>
{/if}
