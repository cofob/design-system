<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { createReactionsController } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, Reaction } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, "ontoggle">, DensityProps {
    items: readonly Reaction[];
    /** Runs when the person adds or removes a reaction. Without it, the reactions are text. */
    onToggle?: (id: string) => void;
    /** Accessible name of the list. */
    label?: string;
    /** Content after the reactions, such as a button that opens an EmojiPicker. */
    children?: Snippet;
  }

  let {
    items,
    onToggle,
    label = "Reactions",
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();

  let root: HTMLUListElement;

  $effect(() => {
    const controller = createReactionsController(root, { managed: true });
    return () => controller.destroy();
  });
</script>

{#snippet content(item: Reaction)}
  <span class="cf-reactions__icon" aria-hidden="true"
    >{#if typeof item.icon === "string"}{item.icon}{:else}{@render item.icon(item)}{/if}</span
  >
  <span class="cf-visually-hidden">{item.label}</span>
  <span class="cf-reactions__count">{item.count}</span>
{/snippet}

<!-- Safari drops the list semantics of a list without markers. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<ul
  {...rest}
  bind:this={root}
  role="list"
  aria-label={label}
  class={cx("cf-reactions", className)}
  data-density={density}
  data-cf-reactions-managed="true"
>
  {#each items as item (item.id)}
    <li>
      {#if onToggle}
        <button
          type="button"
          class="cf-reactions__item"
          aria-pressed={item.selected ?? false}
          title={item.title}
          onclick={() => onToggle(item.id)}>{@render content(item)}</button
        >
      {:else}
        <span class="cf-reactions__item" data-selected={item.selected || undefined} title={item.title}
          >{@render content(item)}</span
        >
      {/if}
    </li>
  {/each}
  {#if children}<li>{@render children()}</li>{/if}
</ul>
