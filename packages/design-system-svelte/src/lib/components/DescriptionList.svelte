<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, DescriptionListItem } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDListElement>, DensityProps {
    items?: readonly DescriptionListItem[];
    layout?: "stacked" | "side-by-side";
    divided?: boolean;
    /** With `side-by-side`, puts the descriptions at the end of the line. Use it for short values and numbers. */
    align?: "start" | "end";
    termWidth?: string;
    /** Smallest width of a column. The items then fill as many columns as there is space for. */
    minColumnWidth?: string;
    children?: Snippet;
  }

  let {
    items = [],
    layout = "stacked",
    divided = false,
    align = "start",
    termWidth,
    minColumnWidth,
    children,
    density,
    class: className,
    style,
    ...rest
  }: Props = $props();
  const listStyle = $derived(
    [
      termWidth && `--cf-description-list-term-width:${termWidth}`,
      minColumnWidth && `--cf-description-list-min-column:${minColumnWidth}`,
      style,
    ]
      .filter(Boolean)
      .join(";") || undefined,
  );
</script>

{#snippet content(value: string | Snippet)}
  {#if typeof value === "string"}{value}{:else}{@render value()}{/if}
{/snippet}

<dl
  class={cx("cf-description-list", className)}
  data-density={density}
  data-layout={layout}
  data-divided={divided || undefined}
  data-align={align === "end" ? align : undefined}
  style={listStyle}
  {...rest}
>
  {#each items as item, index (item.id ?? index)}
    <div data-total={item.total || undefined}>
      <dt>
        {@render content(item.term)}{#if item.detail}{" "}<span class="cf-description-list__detail"
            >{@render content(item.detail)}</span
          >{/if}
      </dt>
      <dd>{@render content(item.description)}</dd>
    </div>
  {/each}
  {@render children?.()}
</dl>
