<script lang="ts">
  import { setContext } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLTableAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import { TABLE_SORT_CONTEXT } from "../table-context.js";
  import type { TableSortContext } from "../table-context.js";
  import type { DensityProps, TableSort } from "../types.js";

  interface Props extends Omit<HTMLTableAttributes, "children">, DensityProps {
    label: string;
    caption?: string;
    headerTone?: "strong" | "muted";
    striped?: boolean;
    minWidth?: string;
    /** Limits the height. The rows then scroll below the header. */
    maxHeight?: string;
    /** Position of the content in each cell. Use middle for rows with buttons or fields. */
    verticalAlign?: "top" | "middle";
    /** Sorted column, or null. The application sorts the rows. */
    sort?: TableSort | null;
    defaultSort?: TableSort | null;
    onSortChange?: (sort: TableSort) => void;
    containerClass?: string;
    children?: Snippet;
  }

  let {
    label,
    caption,
    density,
    headerTone = "strong",
    striped = true,
    minWidth = "36rem",
    maxHeight,
    verticalAlign,
    defaultSort = null,
    sort = $bindable(defaultSort),
    onSortChange,
    containerClass,
    children,
    class: className,
    ...rest
  }: Props = $props();

  setContext<TableSortContext>(TABLE_SORT_CONTEXT, {
    get sort() {
      return sort;
    },
    setSort(next) {
      sort = next;
      onSortChange?.(next);
    },
  });
</script>

<!-- Not a region: a landmark must not have the name of the section around it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard access for horizontally scrollable table) -->
<div
  class={cx("cf-table-container", containerClass)}
  data-density={density}
  role="group"
  aria-label={label}
  tabindex="0"
  style={`--cf-table-min-width:${minWidth}${maxHeight ? `;--cf-table-max-height:${maxHeight}` : ""}`}
>
  <table
    class={cx("cf-table", className)}
    aria-label={label}
    data-header-tone={headerTone}
    data-striped={striped || undefined}
    data-vertical-align={verticalAlign}
    {...rest}
  >
    {#if caption}<caption>{caption}</caption>{/if}
    {@render children?.()}
  </table>
</div>
