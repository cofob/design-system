<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    label: string;
    orientation?: "horizontal" | "vertical";
    attached?: boolean;
    children?: Snippet;
  }

  let {
    label,
    orientation = "horizontal",
    attached = false,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<div
  class={cx("cf-button-group", className)}
  data-density={density}
  role="group"
  aria-label={label}
  data-orientation={orientation}
  data-attached={attached || undefined}
  {...rest}
>
  {@render children?.()}
</div>
