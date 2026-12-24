<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createTreeMemory,
    expandTreeParents,
    getRowTabStop,
    getTreeRows,
    handleTreeEvent,
    hasTreeLinks,
    updateTree,
    type TreeContext,
  } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, TreeItem, TreeMove } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
    /** Accessible name of the tree. */
    label: string;
    items: readonly TreeItem[];
    /** IDs of the selected items. */
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: readonly string[]) => void;
    /** Lets the user select several items. */
    multiple?: boolean;
    /** IDs of the open items. */
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (expanded: readonly string[]) => void;
    /** Runs after Enter or a double click. Without it, both open and close the item. */
    onOpen?: (id: string) => void;
    /** Lets the user change the names with F2 or a double click. */
    onRename?: (id: string, label: string) => void;
    /** ID of the item whose name is edited, or null. */
    renaming?: string | null;
    onRenamingChange?: (id: string | null) => void;
    /** Accessible name of the input for a new name. */
    renameLabel?: string;
    /** Lets the user move items with the pointer or the keyboard. */
    onMove?: (move: TreeMove) => void;
    /** Returns false for a place that is not allowed. */
    canMove?: (move: TreeMove) => boolean;
    /** Runs after a right click or the menu key. The item is selected already. */
    onItemContextMenu?: (id: string, event: MouseEvent) => void;
    /** Set to false to keep the letter keys for shortcuts of the page. */
    typeahead?: boolean;
  }

  let {
    label,
    items,
    defaultValue = [],
    value = $bindable(defaultValue),
    onValueChange,
    multiple = false,
    defaultExpanded = [],
    expanded = $bindable(untrack(() => expandTreeParents(items, value, defaultExpanded))),
    onExpandedChange,
    onOpen,
    onRename,
    renaming = $bindable(null),
    onRenamingChange,
    renameLabel = "New name",
    onMove,
    canMove,
    onItemContextMenu,
    typeahead = true,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const memory = createTreeMemory();
  let root: HTMLUListElement;
  let focused = $state<string | null>(null);
  let inside = $state(false);
  let drop = $state.raw<TreeMove | null>(null);

  const open = $derived(new Set(expanded));
  const selected = $derived(new Set(value));
  const rows = $derived(getTreeRows(items, open));
  const links = $derived(hasTreeLinks(items));
  const tabStop = $derived(getRowTabStop(rows, focused, value)?.id);

  const context = (event?: Event): TreeContext => ({
    root,
    items,
    rows,
    value,
    multiple,
    typeahead,
    expanded: open,
    renaming,
    drop,
    setValue(next) {
      value = next;
      onValueChange?.(next);
    },
    setExpanded(next) {
      expanded = next;
      onExpandedChange?.(next);
    },
    setFocused: (id) => (focused = id),
    setInside: (next) => (inside = next),
    setRenaming(id) {
      if (id === renaming) return;
      renaming = id;
      onRenamingChange?.(id);
    },
    setDrop: (next) => (drop = next),
    onOpen,
    onRename,
    onMove,
    canMove,
    onItemContextMenu: (id) => onItemContextMenu?.(id, event as MouseEvent),
  });
  $effect(() => updateTree(context(), memory));

  function handle<Type extends Event>(own: ((event: never) => unknown) | null | undefined) {
    return (event: Type) => {
      own?.(event as never);
      if (!event.defaultPrevented) handleTreeEvent(context(event), memory, event);
    };
  }
</script>

{#snippet branch(siblings: readonly TreeItem[], level: number)}
  {#each siblings as item, index (item.id)}
    {@const { id, children = [], actions = [], disabled, href } = item}
    {@const isOpen = children.length > 0 ? open.has(id) : undefined}
    {@const isRenaming = renaming === id}
    <li class="cf-tree__item" role="none">
      <!-- The root handles the events of all rows. The buttons are not a part of the name. -->
      <div
        class="cf-tree__row"
        role="treeitem"
        data-value={id}
        data-muted={item.muted || undefined}
        data-drop={drop?.target === id ? drop.place : undefined}
        aria-label={actions.length > 0 || isRenaming ? item.label : undefined}
        aria-level={level}
        aria-posinset={index + 1}
        aria-setsize={siblings.length}
        aria-expanded={isOpen}
        aria-selected={links ? undefined : selected.has(id)}
        aria-current={href !== undefined && selected.has(id) ? "page" : undefined}
        aria-disabled={disabled || undefined}
        tabindex={id === tabStop ? 0 : -1}
        draggable={(onMove && !disabled && !isRenaming) || undefined}
      >
        {#if isOpen !== undefined}<span class="cf-tree__toggle" aria-hidden="true"></span>{/if}
        {#if item.icon}<span class="cf-tree__icon" aria-hidden="true">{@render item.icon(item)}</span>{/if}
        {#if isRenaming}
          <input class="cf-tree__input" aria-label={renameLabel} value={item.label} />
        {:else if href === undefined || disabled}
          <span class="cf-tree__label">{item.label}</span>
        {:else}
          <a class="cf-tree__label" {href} tabindex="-1">{item.label}</a>
        {/if}
        {#if actions.length > 0}
          <span class="cf-tree__actions">
            {#each actions as action (action.id)}
              <button
                type="button"
                class="cf-tree__action"
                data-active={action.active || undefined}
                aria-label={action.label}
                title={action.label}
                tabindex={inside && id === tabStop ? 0 : -1}
                onclick={() => action.onSelect()}>{@render action.icon()}</button
              >
            {/each}
          </span>
        {/if}
      </div>
      {#if isOpen}
        <ul class="cf-tree__group" role="group">{@render branch(children, level + 1)}</ul>
      {/if}
    </li>
  {/each}
{/snippet}

<!-- The rows take the focus, and the root handles their events. -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<ul
  {...rest}
  bind:this={root}
  role="tree"
  class={cx("cf-tree", className)}
  data-density={density}
  data-cf-tree-managed="true"
  aria-label={label}
  aria-multiselectable={multiple || undefined}
  onclick={handle(rest.onclick)}
  ondblclick={handle(rest.ondblclick)}
  onkeydown={handle(rest.onkeydown)}
  oncontextmenu={handle(rest.oncontextmenu)}
  onfocusin={handle(rest.onfocusin)}
  onfocusout={handle(rest.onfocusout)}
  ondragstart={handle(rest.ondragstart)}
  ondragover={handle(rest.ondragover)}
  ondragleave={handle(rest.ondragleave)}
  ondragend={handle(rest.ondragend)}
  ondrop={handle(rest.ondrop)}
>
  {@render branch(items, 1)}
</ul>
