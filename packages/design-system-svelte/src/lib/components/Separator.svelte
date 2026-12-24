<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    orientation?: "horizontal" | "vertical";
    decorative?: boolean;
  }

  let {
    orientation = "horizontal",
    decorative = false,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

{#if orientation === "horizontal"}
  <hr
    class={cx("cf-separator", className)}
    data-density={density}
    aria-hidden={decorative || undefined}
    {...rest}
  />
{:else}
  <span
    class={cx("cf-separator", className)}
    data-density={density}
    role={decorative ? "none" : "separator"}
    aria-orientation={decorative ? undefined : "vertical"}
    aria-hidden={decorative || undefined}
    data-orientation="vertical"
    {...rest}
  ></span>
{/if}
