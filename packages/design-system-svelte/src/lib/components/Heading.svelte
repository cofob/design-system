<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
    level?: 1 | 2 | 3 | 4 | 5 | 6;
    size?: Size | "xl" | "2xl";
    /** Cuts the text after this number of lines. */
    lines?: 1 | 2 | 3;
    children?: Snippet;
  }

  let { as, level, size, lines, children, density, class: className, ...rest }: Props = $props();
  const resolvedLevel = $derived(level ?? (as ? (Number(as.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6) : 2));
  const element = $derived(as ?? (`h${resolvedLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"));
</script>

<svelte:element
  this={element}
  class={cx("cf-heading", className)}
  data-density={density}
  data-size={size}
  data-level={resolvedLevel}
  data-lines={lines}
  {...rest}
>
  {@render children?.()}
</svelte:element>
