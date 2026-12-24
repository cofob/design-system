<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, ListItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
    items: readonly ListItem[];
    variant?: "plain" | "divided" | "bordered";
  }

  let { items, variant = "divided", density, class: className, ...rest }: Props = $props();
</script>

{#snippet content(value: string | Snippet<[ListItem]>, item: ListItem)}
  {#if typeof value === "string"}{value}{:else}{@render value(item)}{/if}
{/snippet}

<!-- Safari drops the list semantics of a list without markers. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<ul role="list" class={cx("cf-list", className)} data-density={density} data-variant={variant} {...rest}>
  {#each items as item (item.id)}
    <li class="cf-list__item">
      {#if item.leading}<span class="cf-list__leading">{@render item.leading(item)}</span>{/if}
      <div class="cf-list__content">
        <div class="cf-list__title">
          {#if item.href === undefined}{@render content(item.title, item)}{:else}<a
              class="cf-list__link"
              href={item.href}>{@render content(item.title, item)}</a
            >{/if}
        </div>
        {#if item.description}
          <div class="cf-list__description">{@render content(item.description, item)}</div>
        {/if}
      </div>
      {#if item.trailing}<div class="cf-list__trailing">{@render content(item.trailing, item)}</div>{/if}
    </li>
  {/each}
</ul>
