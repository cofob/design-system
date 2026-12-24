<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Width of all labels, such as `8em`. */
    labelWidth?: string;
    children?: Snippet;
  }

  let { labelWidth, density, class: className, style, children, ...rest }: Props = $props();
  const layoutStyle = $derived(
    labelWidth
      ? [`--cf-field-label-width:${labelWidth}`, style].filter(Boolean).join(";")
      : (style ?? undefined),
  );
</script>

<div class={cx("cf-field-layout", className)} data-density={density} style={layoutStyle} {...rest}>
  {@render children?.()}
</div>
