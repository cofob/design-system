<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "div" | "ul" | "ol";
    gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
    align?: "start" | "center" | "end" | "stretch";
    children?: Snippet;
  }

  let {
    as = "div",
    gap = "md",
    align = "stretch",
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={as}
  class={cx("cf-stack", className)}
  data-density={density}
  data-gap={gap}
  data-align={align}
  {...rest}
>
  {@render children?.()}
</svelte:element>
