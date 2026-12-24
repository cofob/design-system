<script lang="ts">
  import {
    type ListItem,
    Button,
    Container,
    EmptyState,
    Heading,
    Highlight,
    Inline,
    Link,
    List,
    Panel,
    RelativeTime,
    SearchField,
    Section,
    SegmentedControl,
    Splitter,
    Stack,
    Tag,
    TagsInput,
    Text,
    toast,
  } from "@cofob/design-system-svelte";
  import { History, Plus, Trash2 } from "@lucide/svelte";
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import NoteEditor from "$lib/components/NoteEditor.svelte";
  import NoteLinks from "$lib/components/NoteLinks.svelte";
  import NoteReader from "$lib/components/NoteReader.svelte";
  import NoteVersions from "$lib/components/NoteVersions.svelte";
  import RichText from "$lib/components/RichText.svelte";
  import { paths, toPlainText, url } from "$lib/references";
  import { phone, wide } from "$lib/screen";
  import { workspace } from "$lib/store.svelte";

  let query = $state("");
  let tags = $state<readonly string[]>([]);
  let versionsOpen = $state(false);

  const note = $derived(workspace.note(page.url.searchParams.get("note")));
  const noteId = $derived(note?.id);
  let mode = $state("read");
  /** Changes when a version is restored, because the editor keeps its own text. */
  let revision = $state(0);

  // An empty note opens in the editor. Later changes of its text do not change the mode.
  $effect.pre(() => {
    const id = noteId;
    mode = untrack(() => (id && !workspace.note(id)?.body ? "edit" : "read"));
  });

  const found = $derived(
    workspace.notes
      .filter(
        ({ title, body, tags: own }) =>
          tags.every((tag) => own.includes(tag)) &&
          `${title} ${toPlainText(body)}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
      .toSorted((a, b) => b.updatedAt - a.updatedAt),
  );

  function create() {
    void goto(url(paths.note(workspace.addNote())));
  }

  async function remove(id: string) {
    const restore = workspace.deleteNote(id);
    await goto(url("/notes/"));
    toast({ title: "Note deleted", action: { label: "Undo", onClick: restore } });
  }
</script>

<svelte:head><title>{note ? note.title || "New note" : "Notes"} — Weather station</title></svelte:head>

{#snippet title({ id }: ListItem)}
  <Highlight text={workspace.note(id)?.title || "Note without a title"} {query} />
{/snippet}

{#snippet description({ id }: ListItem)}
  {@const item = workspace.note(id)}
  {#if item}
    {workspace.person(item.author).name}, <RelativeTime value={item.updatedAt} now={Date.now()} />
  {/if}
{/snippet}

{#snippet list()}
  <Panel aria-label="All notes"
    ><Stack>
      <Inline justify="between">
        <Heading level={note ? 2 : 1} size="md">Notes</Heading>
        <Button size="sm" onclick={create}>
          {#snippet leading()}<Plus aria-hidden="true" />{/snippet}
          New note
        </Button>
      </Inline>
      <SearchField aria-label="Search in notes" placeholder="Search in notes" bind:value={query} />
      <TagsInput label="Tags" placeholder="For example, plan" bind:value={tags} />
      {#if found.length > 0}
        <List items={found.map(({ id }) => ({ id, title, description, href: url(paths.note(id)) }))} />
      {:else}
        <EmptyState title="No notes found">
          {#snippet action()}
            <Button
              variant="secondary"
              onclick={() => {
                query = "";
                tags = [];
              }}>Clear the search</Button
            >
          {/snippet}
        </EmptyState>
      {/if}
    </Stack></Panel
  >
{/snippet}

{#snippet selected()}
  {#if note}
    <article>
      <Container style="max-inline-size: 64rem"
        ><Section spacing="sm"
          ><Stack gap="lg">
            {#if phone.current}<Link href={url("/notes/")}>All notes</Link>{/if}
            <Stack gap="sm">
              <Heading level={1} size="xl">{note.title || "Note without a title"}</Heading>
              <Text size="sm" tone="muted">
                {workspace.person(note.author).name}, <RelativeTime value={note.updatedAt} now={Date.now()} />
              </Text>
              {#if note.tags.length > 0 && mode === "read"}
                <Inline gap="xs">
                  {#each note.tags as tag (tag)}<Tag>{tag}</Tag>{/each}
                </Inline>
              {/if}
              <Inline gap="sm">
                <SegmentedControl
                  label="Mode"
                  labelHidden
                  size="sm"
                  options={[
                    { value: "read", label: "Read" },
                    { value: "edit", label: "Edit" },
                  ]}
                  bind:value={mode}
                />
                <Button variant="secondary" size="sm" onclick={() => (versionsOpen = true)}>
                  {#snippet leading()}<History aria-hidden="true" />{/snippet}
                  Versions
                </Button>
                <Button variant="ghost" size="sm" onclick={() => void remove(note.id)}>
                  {#snippet leading()}<Trash2 aria-hidden="true" />{/snippet}
                  Delete
                </Button>
              </Inline>
            </Stack>
            {#key `${note.id} ${revision}`}
              {#if mode === "edit"}<NoteEditor {note} />{:else}<NoteReader {note} />{/if}
            {/key}
            <NoteVersions {note} bind:open={versionsOpen} onRestore={() => (revision += 1)} />
          </Stack></Section
        ></Container
      >
    </article>
  {:else}
    <Container><Section spacing="sm"><EmptyState title="Select a note" /></Section></Container>
  {/if}
{/snippet}

{#snippet links()}
  {#if note}<Panel aria-label={mode === "edit" ? "Preview" : "Links"}
      ><Stack gap="lg">
        {#if mode === "edit"}
          <Heading level={2} size="sm">Preview</Heading>
          <RichText source={note.body} headingOffset={1} />
        {:else}
          <NoteLinks {note} />
        {/if}
      </Stack></Panel
    >{/if}
{/snippet}

<!-- A phone shows the list or the note. -->
<Splitter
  panes={[
    ...(phone.current && note
      ? []
      : [
          {
            id: "list",
            content: list,
            ...(phone.current
              ? {}
              : { size: "24%" as const, min: 240, max: "50%" as const, label: "Width of the list" }),
          },
        ]),
    ...(phone.current && !note ? [] : [{ id: "note", content: selected, min: 240 }]),
    ...(wide.current && note
      ? [
          {
            id: "links",
            content: links,
            size: "24%" as const,
            min: 320,
            max: "50%" as const,
            label: "Width of the links",
          },
        ]
      : []),
  ]}
/>
