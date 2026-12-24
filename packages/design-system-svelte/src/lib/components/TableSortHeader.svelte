<script lang="ts">
  import { getContext } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLThAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import { TABLE_SORT_CONTEXT } from "../table-context.js";
  import type { TableSortContext } from "../table-context.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLThAttributes, "children">, DensityProps {
    /** ID of the column in the sort value of the table. */
    column: string;
    children?: Snippet;
  }

  let { column, children, density, class: className, ...rest }: Props = $props();

  const context = getContext<TableSortContext | undefined>(TABLE_SORT_CONTEXT);
  if (!context) throw new Error("TableSortHeader needs a Table around it.");
  const direction = $derived(context.sort?.column === column ? context.sort.direction : undefined);

  function toggle() {
    context?.setSort({ column, direction: direction === "ascending" ? "descending" : "ascending" });
  }
</script>

<th
  scope="col"
  {...rest}
  class={cx("cf-table-sort-header", className)}
  data-density={density}
  aria-sort={direction}
>
  <button type="button" class="cf-table-sort-header__button" onclick={toggle}>{@render children?.()}</button>
</th>
