<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Buttons at the end of the bar. */
    actions?: Snippet;
    children?: Snippet;
  }

  let { actions, children, density, class: className, ...rest }: Props = $props();
</script>

<div class={cx("cf-action-bar", className)} data-density={density} {...rest}>
  {#if children}<div class="cf-action-bar__content">{@render children()}</div>{/if}
  {#if actions}<div class="cf-action-bar__actions">{@render actions()}</div>{/if}
</div>
