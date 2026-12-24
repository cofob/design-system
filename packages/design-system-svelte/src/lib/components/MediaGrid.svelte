<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "ul" | "div";
    /** `tiles` shows equal squares and cuts the edges of the pictures. */
    variant?: "fit" | "tiles";
    children?: Snippet;
  }

  let { as = "ul", variant = "fit", children, density, class: className, ...rest }: Props = $props();
</script>

<svelte:element
  this={as}
  class={cx("cf-media-grid", className)}
  data-density={density}
  data-variant={variant === "tiles" ? variant : undefined}
  {...rest}
>
  {@render children?.()}
</svelte:element>
