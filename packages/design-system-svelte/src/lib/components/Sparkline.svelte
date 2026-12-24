<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import { getSparklinePaths } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, Tone } from "../types.js";

  interface Props
    extends
      Omit<
        SVGAttributes<SVGSVGElement>,
        "values" | "min" | "max" | "children" | "viewBox" | "preserveAspectRatio"
      >,
      DensityProps {
    /** Values from the oldest to the newest. Null makes a gap. */
    values: readonly (number | null)[];
    /** Text alternative. */
    label: string;
    tone?: Tone;
    /** Fills the space below the line. */
    area?: boolean;
    min?: number;
    max?: number;
  }

  let {
    values,
    label,
    tone = "accent",
    area = false,
    min,
    max,
    density,
    class: className,
    ...rest
  }: Props = $props();
  const paths = $derived(getSparklinePaths(values, { min, max }));
</script>

<svg
  class={cx("cf-sparkline", className)}
  data-density={density}
  data-tone={tone}
  viewBox="0 0 100 32"
  preserveAspectRatio="none"
  role="img"
  aria-label={label}
  {...rest}
>
  {#if area && paths.area}<path class="cf-sparkline__area" d={paths.area} />{/if}
  {#if paths.line}<path class="cf-sparkline__line" d={paths.line} />{/if}
  {#if paths.points}<path class="cf-sparkline__points" d={paths.points} />{/if}
</svg>
