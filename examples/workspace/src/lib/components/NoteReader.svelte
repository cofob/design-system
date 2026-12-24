<script lang="ts">
  import { getMarkdownHeadings, type MarkdownHeading } from "@cofob/design-system-markdown";
  import { EmptyState, Split, TableOfContents, type TableOfContentsItem } from "@cofob/design-system-svelte";
  import type { Note } from "$lib/types";
  import RichText from "./RichText.svelte";

  /** Shorter notes need no table of contents. */
  const MIN_HEADINGS = 4;
  const options = { headingIds: true, idPrefix: "note-" };

  let { note }: { note: Note } = $props();

  const headings = $derived(getMarkdownHeadings(note.body, options));

  /** Headings of level 3 go below the heading before them. */
  function nest(list: MarkdownHeading[]) {
    const items: (TableOfContentsItem & { children: TableOfContentsItem[] })[] = [];
    for (const { id, text, level } of list) {
      const parent = items.at(-1);
      if (level > 2 && parent) parent.children.push({ id, label: text });
      else items.push({ id, label: text, children: [] });
    }
    return items;
  }
</script>

{#snippet contents()}
  <TableOfContents items={nest(headings)} />
{/snippet}

{#if !note.body.trim()}
  <EmptyState title="The note is empty" description="Select Edit to write the text." />
{:else if headings.length < MIN_HEADINGS}
  <RichText source={note.body} {...options} />
{:else}
  <Split side={contents} sidePosition="end" sideWidth="12rem" gap="xl" narrowSide="hidden" sticky>
    <RichText source={note.body} {...options} />
  </Split>
{/if}
