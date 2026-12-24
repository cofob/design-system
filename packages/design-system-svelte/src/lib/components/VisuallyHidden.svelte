<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";

  interface Props extends HTMLAttributes<HTMLElement> {
    as?: "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
    /** Shows the content while it, or an element inside it, has focus. */
    focusable?: boolean;
    children?: Snippet;
  }

  let { as = "span", focusable = false, children, class: className, ...rest }: Props = $props();
</script>

<svelte:element
  this={as}
  class={cx("cf-visually-hidden", className)}
  data-focusable={focusable || undefined}
  {...rest}>{@render children?.()}</svelte:element
>
