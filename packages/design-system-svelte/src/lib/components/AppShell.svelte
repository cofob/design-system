<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Width of the content of Container, Navbar, and Footer. */
    width?: "default" | "wide" | "full";
    /** Makes the shell as high as the window. The page does not scroll, only main and the parts in it. */
    fullHeight?: boolean;
    children?: Snippet;
  }

  let {
    width = "default",
    fullHeight = false,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<div
  class={cx("cf-app-shell", className)}
  data-density={density}
  data-width={width === "default" ? undefined : width}
  data-full-height={fullHeight || undefined}
  {...rest}
>
  {@render children?.()}
</div>
