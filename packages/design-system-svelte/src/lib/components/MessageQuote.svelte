<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "onselect">, DensityProps {
    /** Person who wrote the message, or a title such as "Pinned message". */
    author: string;
    /** Start of the message. It stays in one line. */
    children?: Snippet;
    /** Small picture or icon before the text. */
    leading?: Snippet;
    /** Makes the quote a link to the message. */
    href?: string;
    /** Makes the quote a button. */
    onSelect?: () => void;
    /** Adds a remove button. */
    onRemove?: () => void;
    removeLabel?: string;
  }

  let {
    author,
    children,
    leading,
    href,
    onSelect,
    onRemove,
    removeLabel = "Remove quote",
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

{#snippet content()}
  {#if leading}<span class="cf-message-quote__leading">{@render leading()}</span>{/if}
  <span class="cf-message-quote__author">{author}</span>
  <span class="cf-message-quote__text">{@render children?.()}</span>
{/snippet}

<div {...rest} class={cx("cf-message-quote", className)} data-density={density}>
  {#if href !== undefined}
    <a class="cf-message-quote__content" {href}>{@render content()}</a>
  {:else if onSelect}
    <button type="button" class="cf-message-quote__content" onclick={() => onSelect()}
      >{@render content()}</button
    >
  {:else}
    <div class="cf-message-quote__content">{@render content()}</div>
  {/if}
  {#if onRemove}
    <button
      type="button"
      class="cf-icon-button"
      data-variant="ghost"
      data-size="sm"
      aria-label={removeLabel}
      title={removeLabel}
      onclick={() => onRemove()}
    >
      <span class="cf-message-quote__remove-icon" aria-hidden="true"></span>
    </button>
  {/if}
</div>
