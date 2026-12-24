<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "div" | "ul" | "ol";
    /** Largest number of columns. Columns drop when they would be narrower than `minColumnWidth`. */
    columns?: 1 | 2 | 3 | 4 | 5 | 6;
    minColumnWidth?: string;
    gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
    align?: "start" | "center" | "end" | "stretch";
    children?: Snippet;
  }

  let {
    as = "div",
    columns,
    minColumnWidth,
    gap = "md",
    align = "stretch",
    children,
    density,
    class: className,
    style,
    ...rest
  }: Props = $props();
  const gridStyle = $derived(
    minColumnWidth
      ? [`--cf-grid-min-column:${minColumnWidth}`, style].filter(Boolean).join(";")
      : (style ?? undefined),
  );
</script>

<svelte:element
  this={as}
  class={cx("cf-grid", className)}
  data-density={density}
  data-columns={columns}
  data-gap={gap}
  data-align={align}
  style={gridStyle}
  {...rest}
>
  {@render children?.()}
</svelte:element>
