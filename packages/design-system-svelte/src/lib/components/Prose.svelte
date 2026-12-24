<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    size?: "narrow" | "default" | "full";
    /** Limits the length of text lines. Code, tables, and figures keep the complete width. */
    readableText?: boolean;
    children?: Snippet;
  }

  let {
    size = "narrow",
    readableText = false,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<article
  class={cx("cf-prose", className)}
  data-density={density}
  data-size={size}
  data-readable-text={readableText || undefined}
  {...rest}
>
  {@render children?.()}
</article>
