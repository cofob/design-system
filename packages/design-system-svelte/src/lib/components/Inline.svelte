<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "div" | "ul" | "ol";
    gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
    align?: "start" | "center" | "end" | "baseline" | "stretch";
    justify?: "start" | "center" | "end" | "between";
    wrap?: boolean;
    children?: Snippet;
  }

  let {
    as = "div",
    gap = "md",
    align = "center",
    justify = "start",
    wrap = true,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={as}
  class={cx("cf-inline", className)}
  data-density={density}
  data-gap={gap}
  data-align={align}
  data-justify={justify}
  data-wrap={wrap}
  {...rest}
>
  {@render children?.()}
</svelte:element>
