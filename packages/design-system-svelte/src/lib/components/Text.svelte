<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "p" | "span" | "div" | "small";
    size?: Size;
    tone?: "default" | "muted" | "subtle";
    /** Cuts the text after this number of lines. */
    lines?: 1 | 2 | 3;
    children?: Snippet;
  }

  let {
    as = "p",
    size = "md",
    tone = "default",
    lines,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={as}
  class={cx("cf-text", className)}
  data-density={density}
  data-size={size}
  data-tone={tone === "default" ? undefined : tone}
  data-lines={lines}
  {...rest}
>
  {@render children?.()}
</svelte:element>
