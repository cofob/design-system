<script lang="ts">
  import { EmptyState, Panel, Splitter } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";
  import { wide } from "$lib/screen";

  interface Props {
    /** A SidePanel, or nothing if no item is selected. */
    details?: Snippet;
    emptyTitle: string;
    /** Long rows are hard to read, so the details get the additional width. */
    rows: boolean;
    children: Snippet;
  }

  let { details, emptyTitle, rows, children }: Props = $props();
</script>

{#snippet empty()}
  <Panel aria-label="Details"><EmptyState title={emptyTitle} /></Panel>
{/snippet}

<!-- The details are next to the list on a wide screen. Otherwise SidePanel is a drawer. -->
<Splitter
  panes={[
    {
      id: "list",
      content: children,
      ...(wide.current && rows ? { size: 960, min: 480, label: "Width of the list" } : {}),
    },
    ...(wide.current
      ? [
          {
            id: "details",
            content: details ?? empty,
            min: 384,
            ...(rows ? {} : { size: "26%" as const, max: "50%" as const, label: "Width of the details" }),
          },
        ]
      : []),
  ]}
/>
{#if !wide.current}{@render details?.()}{/if}
