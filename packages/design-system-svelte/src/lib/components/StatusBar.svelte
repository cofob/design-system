<script lang="ts">
  import { createStatusBarController } from "@cofob/design-system-css";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Accessible name. */
    label?: string;
    /** Items at the end. They stay when the others have no space. */
    end?: Snippet;
    children?: Snippet;
  }

  let { label = "Status", end, density, class: className, children, ...rest }: Props = $props();
  let root: HTMLDivElement;

  $effect(() => {
    // The part at the end can appear later.
    void end;
    const controller = createStatusBarController(root);
    return () => controller.destroy();
  });
</script>

<div
  bind:this={root}
  class={cx("cf-status-bar", className)}
  role="group"
  aria-label={label}
  data-density={density}
  {...rest}
>
  <div class="cf-status-bar__items">{@render children?.()}</div>
  {#if end}<div class="cf-status-bar__end">{@render end()}</div>{/if}
</div>
