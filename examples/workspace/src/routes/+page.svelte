<script lang="ts">
  import {
    type ListItem,
    Container,
    EmptyState,
    Grid,
    Heading,
    Link,
    List,
    RelativeTime,
    Section,
    Stack,
  } from "@cofob/design-system-svelte";
  import DueDate from "$lib/components/DueDate.svelte";
  import FileIcon from "$lib/components/FileIcon.svelte";
  import { mentions, paths, toPlainText, url } from "$lib/references";
  import { workspace, YOU } from "$lib/store.svelte";
  import { statusLabel } from "$lib/tasks";

  const LENGTH = 5;
  const today = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format();

  /** Tasks without a date come last. */
  const tasks = $derived(
    workspace.tasks
      .filter(({ status, people }) => status !== "done" && people.includes(YOU))
      .toSorted((a, b) => (a.due || "9").localeCompare(b.due || "9")),
  );
  const messages = $derived(
    workspace.messages
      .filter(({ author, text }) => author !== YOU && mentions(text, workspace.you))
      .toSorted((a, b) => b.at - a.at)
      .slice(0, LENGTH),
  );
  const notes = $derived(workspace.notes.toSorted((a, b) => b.updatedAt - a.updatedAt).slice(0, LENGTH));
  const files = $derived(workspace.files.toSorted((a, b) => b.at - a.at).slice(0, LENGTH));
</script>

<svelte:head><title>Today — Weather station</title></svelte:head>

{#snippet status({ id }: ListItem)}{statusLabel(workspace.task(id)?.status ?? "todo")}{/snippet}

{#snippet due({ id }: ListItem)}
  {@const task = workspace.task(id)}
  {#if task}<DueDate {task} />{/if}
{/snippet}

{#snippet messageSource({ id }: ListItem)}
  {@const message = workspace.message(id)}
  {#if message}
    {workspace.person(message.author).name} in {message.channel},
    <RelativeTime value={message.at} now={Date.now()} />
  {/if}
{/snippet}

{#snippet changed({ id }: ListItem)}
  {@const item = workspace.note(id)}
  {#if item}{workspace.person(item.author).name}, <RelativeTime
      value={item.updatedAt}
      now={Date.now()}
    />{/if}
{/snippet}

{#snippet added({ id }: ListItem)}
  {@const file = workspace.file(id)}
  {#if file}{workspace.person(file.author).name}, <RelativeTime value={file.at} now={Date.now()} />{/if}
{/snippet}

{#snippet icon({ id }: ListItem)}<FileIcon kind={workspace.file(id)?.kind ?? "text"} />{/snippet}

<Container>
  <Section spacing="sm">
    <Stack gap="lg">
      <Heading level={1} size="xl">{today}</Heading>
      <Grid columns={4} minColumnWidth="23rem" gap="xl">
        <section>
          <Heading level={2} size="sm">Your tasks</Heading>
          {#if tasks.length > 0}
            <List
              items={tasks.map(({ id, title }) => ({
                id,
                title,
                description: status,
                trailing: due,
                href: url(paths.task(id)),
              }))}
            />
          {:else}
            <EmptyState title="No open tasks">
              {#snippet action()}<Link href={url("/tasks/")}>All tasks</Link>{/snippet}
            </EmptyState>
          {/if}
        </section>
        <section>
          <Heading level={2} size="sm">Messages that mention you</Heading>
          {#if messages.length > 0}
            <List
              items={messages.map(({ id, channel, text }) => ({
                id,
                title: toPlainText(text),
                description: messageSource,
                href: url(paths.message(channel, id)),
              }))}
            />
          {:else}
            <EmptyState title="No messages" />
          {/if}
        </section>
        <section>
          <Heading level={2} size="sm">Last changed notes</Heading>
          <List
            items={notes.map(({ id, title }) => ({
              id,
              title: title || "Note without a title",
              description: changed,
              href: url(paths.note(id)),
            }))}
          />
        </section>
        <section>
          <Heading level={2} size="sm">New files</Heading>
          <List
            items={files.map(({ id, name }) => ({
              id,
              title: name,
              description: added,
              leading: icon,
              href: url(paths.file(id)),
            }))}
          />
        </section>
      </Grid>
    </Stack>
  </Section>
</Container>
