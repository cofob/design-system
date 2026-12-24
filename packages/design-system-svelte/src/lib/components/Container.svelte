<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    size?: "narrow" | "default" | "wide" | "full";
    children?: Snippet;
  }

  let { size = "default", children, density, class: className, ...rest }: Props = $props();
</script>

<div class={cx("cf-container", className)} data-density={density} data-size={size} {...rest}>
  {@render children?.()}
</div>
