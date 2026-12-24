<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { createTableOfContentsController } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, TableOfContentsItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    items: readonly TableOfContentsItem[];
    label?: string;
    /** Current section. Null marks none. */
    activeId?: string | null;
    defaultActiveId?: string | null;
    onActiveChange?: (id: string | null) => void;
  }

  const generatedId = $props.id();

  let {
    items,
    label = "On this page",
    defaultActiveId = null,
    activeId = $bindable(defaultActiveId),
    onActiveChange,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const titleId = `cf-table-of-contents-${generatedId}-title`;
  let root: HTMLElement;

  function itemIds(entries: readonly TableOfContentsItem[]): string[] {
    return entries.flatMap((entry) => [entry.id, ...itemIds(entry.children ?? [])]);
  }
  const sectionKey = $derived(JSON.stringify(itemIds(items)));

  $effect(() => {
    void sectionKey;
    const controller = createTableOfContentsController(root, {
      reflectActive: false,
      onActiveChange(id) {
        if (activeId === id) return;
        activeId = id;
        onActiveChange?.(id);
      },
    });
    return () => controller.destroy();
  });
</script>

{#snippet list(entries: readonly TableOfContentsItem[])}
  <ol class="cf-table-of-contents__list">
    {#each entries as item (item.id)}
      <li class="cf-table-of-contents__item">
        <a
          class="cf-table-of-contents__link"
          href={`#${encodeURIComponent(item.id)}`}
          aria-current={item.id === activeId ? "location" : undefined}>{item.label}</a
        >
        {#if item.children?.length}{@render list(item.children)}{/if}
      </li>
    {/each}
  </ol>
{/snippet}

<nav
  aria-labelledby={rest["aria-label"] ? undefined : titleId}
  {...rest}
  bind:this={root}
  class={cx("cf-table-of-contents", className)}
  data-density={density}
  data-cf-table-of-contents
  data-cf-table-of-contents-managed="true"
>
  <p class="cf-table-of-contents__title" id={titleId}>{label}</p>
  {@render list(items)}
</nav>
