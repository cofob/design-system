<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createRowsMemory,
    getListboxRows,
    getRowTabStop,
    handleListboxEvent,
    updateRows,
    type RowsContext,
  } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, ListboxItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
    /** Accessible name of the listbox. */
    label: string;
    items: readonly ListboxItem[];
    /** IDs of the selected options. */
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: readonly string[]) => void;
    /** Lets the user select several options. */
    multiple?: boolean;
    /** Runs after Enter or a double click. */
    onOpen?: (id: string) => void;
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
    onOpen,
    typeahead = true,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const memory = createRowsMemory();
  let root: HTMLUListElement;
  let focused = $state<string | null>(null);

  const selected = $derived(new Set(value));
  const rows = $derived(getListboxRows(items));
  const tabStop = $derived(getRowTabStop(rows, focused, value)?.id);

  const context = (): RowsContext => ({
    root,
    rows,
    value,
    multiple,
    typeahead,
    setValue(next) {
      value = next;
      onValueChange?.(next);
    },
    setFocused: (id) => (focused = id),
    onOpen,
  });
  $effect(() => updateRows(context(), memory));

  function handle<Type extends Event>(own: ((event: never) => unknown) | null | undefined) {
    return (event: Type) => {
      own?.(event as never);
      if (!event.defaultPrevented) handleListboxEvent(context(), memory, event);
    };
  }
</script>

{#snippet content(part: string | Snippet<[ListboxItem]>, item: ListboxItem)}
  {#if typeof part === "string"}{part}{:else}{@render part(item)}{/if}
{/snippet}

<!-- The options take the focus, and the root handles their events. -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<ul
  {...rest}
  bind:this={root}
  role="listbox"
  class={cx("cf-listbox", className)}
  data-density={density}
  data-cf-listbox-managed="true"
  aria-label={label}
  aria-multiselectable={multiple || undefined}
  onclick={handle(rest.onclick)}
  ondblclick={handle(rest.ondblclick)}
  onkeydown={handle(rest.onkeydown)}
  onfocusin={handle(rest.onfocusin)}
  onfocusout={handle(rest.onfocusout)}
>
  {#each items as item (item.id)}
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <li
      role="option"
      class="cf-listbox__option"
      data-value={item.id}
      data-muted={item.muted || undefined}
      aria-selected={selected.has(item.id)}
      aria-disabled={item.disabled || undefined}
      tabindex={item.id === tabStop ? 0 : -1}
    >
      {#if item.leading}<span class="cf-listbox__leading">{@render item.leading(item)}</span>{/if}
      <span class="cf-listbox__content">
        <span class="cf-listbox__label">{item.label}</span>
        {#if item.description}
          <span class="cf-listbox__description">{@render content(item.description, item)}</span>
        {/if}
      </span>
      {#if item.meta}
        <span class="cf-listbox__meta">{@render content(item.meta, item)}</span>
      {/if}
      {#if item.trailing}
        <span class="cf-listbox__trailing">{@render content(item.trailing, item)}</span>
      {/if}
    </li>
  {/each}
</ul>
