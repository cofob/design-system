<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, Tone } from "../types.js";

  interface Props extends HTMLAttributes<HTMLSpanElement>, DensityProps {
    tone?: Tone;
    /** Shows a slow pulse around the dot. */
    animated?: boolean;
    children: Snippet;
  }

  let { tone = "neutral", animated = false, children, density, class: className, ...rest }: Props = $props();
</script>

<span
  class={cx("cf-status-indicator", className)}
  data-density={density}
  data-tone={tone}
  data-animated={animated || undefined}
  {...rest}>{@render children()}</span
>
