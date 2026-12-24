<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { createEmojiPickerController, type EmojiPickerController } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, EmojiPickerGroup, EmojiPickerItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onselect">, DensityProps {
    groups: readonly EmojiPickerGroup[];
    onSelect?: (item: EmojiPickerItem) => void;
    /** `lg` is for stickers. */
    size?: "md" | "lg";
    /** Name of the search field and its placeholder. */
    searchLabel?: string;
    /** Text for a search without a result. */
    emptyLabel?: string;
  }

  const id = $props.id();

  let {
    groups,
    onSelect,
    size = "md",
    searchLabel = "Search",
    emptyLabel = "Nothing found",
    density,
    class: className,
    ...rest
  }: Props = $props();

  let root: HTMLDivElement;
  let controller: EmojiPickerController | undefined;

  // The controller owns the hidden state and the tab stop of the items.
  $effect(() => {
    const current = createEmojiPickerController(root);
    controller = current;
    return () => current.destroy();
  });
  $effect(() => {
    // Items that change in place also count.
    for (const { items } of groups)
      for (const { id: item, label, keywords } of items) void [item, label, keywords];
    controller?.update();
  });
</script>

<div
  {...rest}
  bind:this={root}
  class={cx("cf-emoji-picker", className)}
  data-density={density}
  data-size={size}
  data-cf-emoji-picker-managed="true"
>
  <input
    class="cf-input"
    type="search"
    data-size="sm"
    aria-label={searchLabel}
    placeholder={searchLabel}
    autocomplete="off"
    data-cf-emoji-search
  />
  <div class="cf-emoji-picker__groups">
    {#each groups as group (group.id)}
      <div class="cf-emoji-picker__group" role="group" aria-labelledby={`${id}-${group.id}`}>
        <div class="cf-emoji-picker__label">
          <span id={`${id}-${group.id}`}>{group.label}</span>
          {#if typeof group.detail === "string"}{group.detail}{:else}{@render group.detail?.()}{/if}
        </div>
        <div class="cf-emoji-picker__items">
          {#each group.items as item (item.id)}
            <button
              type="button"
              class="cf-emoji-picker__item"
              aria-label={item.label}
              title={item.label}
              data-keywords={item.keywords}
              onclick={() => onSelect?.(item)}
              >{#if typeof item.icon === "string"}{item.icon}{:else}{@render item.icon(item)}{/if}</button
            >
          {/each}
        </div>
      </div>
    {/each}
    <p class="cf-emoji-picker__empty" data-cf-emoji-empty hidden>{emptyLabel}</p>
  </div>
</div>
