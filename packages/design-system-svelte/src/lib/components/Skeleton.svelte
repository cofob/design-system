<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLSpanElement>, DensityProps {
    variant?: "text" | "rectangle" | "circle";
    width?: string;
    height?: string;
  }

  let { variant = "rectangle", width, height, density, class: className, style, ...rest }: Props = $props();
  const dimensions = $derived(
    [style, width ? `width:${width}` : "", height ? `height:${height}` : ""].filter(Boolean).join(";"),
  );
</script>

<span
  class={cx("cf-skeleton", className)}
  data-density={density}
  data-variant={variant}
  aria-hidden="true"
  style={dimensions || undefined}
  {...rest}
></span>
