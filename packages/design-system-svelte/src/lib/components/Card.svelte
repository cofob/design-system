<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    variant?: "default" | "elevated" | "outlined" | "interactive";
    padding?: "none" | "sm" | "md" | "lg";
    href?: string;
    as?: "article" | "section" | "div";
    children?: Snippet;
  }

  let {
    variant = "default",
    padding = "md",
    href,
    as = "div",
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

{#if href}
  <a
    class={cx("cf-card", className)}
    data-density={density}
    data-variant={variant}
    data-padding={padding}
    {href}
    {...rest}
  >
    {@render children?.()}
  </a>
{:else}
  <svelte:element
    this={as}
    class={cx("cf-card", className)}
    data-density={density}
    data-variant={variant}
    data-padding={padding}
    {...rest}
  >
    {@render children?.()}
  </svelte:element>
{/if}
