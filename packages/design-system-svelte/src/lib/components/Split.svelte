<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    side: Snippet;
    sidePosition?: "start" | "end";
    sideWidth?: string;
    gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
    /** Keeps the side column on the screen while the content scrolls. */
    sticky?: boolean;
    /** Place of the side column if there is no space next to the content. */
    narrowSide?: "stacked" | "hidden";
    children?: Snippet;
  }

  let {
    side,
    sidePosition = "start",
    sideWidth,
    gap = "lg",
    sticky = false,
    narrowSide = "stacked",
    children,
    density,
    class: className,
    style,
    ...rest
  }: Props = $props();
  const splitStyle = $derived(
    sideWidth
      ? [`--cf-split-side-width:${sideWidth}`, style].filter(Boolean).join(";")
      : (style ?? undefined),
  );
</script>

<div
  class={cx("cf-split", className)}
  data-density={density}
  data-gap={gap}
  data-sticky={sticky || undefined}
  data-narrow-side={narrowSide === "hidden" ? narrowSide : undefined}
  style={splitStyle}
  {...rest}
>
  {#if sidePosition === "start"}<div class="cf-split__side">{@render side()}</div>{/if}
  <div class="cf-split__content">{@render children?.()}</div>
  {#if sidePosition === "end"}<div class="cf-split__side">{@render side()}</div>{/if}
</div>
