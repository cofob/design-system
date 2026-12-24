<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLSpanElement>, DensityProps {
    /** CSS colors, next to each other in one sample. */
    colors: readonly string[];
  }

  let { colors, density, class: className, children, ...rest }: Props = $props();
</script>

<span class={cx("cf-swatch", className)} data-density={density} {...rest}>
  <span class="cf-swatch__colors" aria-hidden="true">
    {#each colors as color, index (index)}<span style:background={color}></span>{/each}
  </span>
  {@render children?.()}
</span>
