<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    /** Short text above the title. */
    eyebrow?: string;
    /** Heading of level 2. It also names the section. */
    title?: string;
    titleSize?: "md" | "lg" | "xl";
    description?: string;
    /** Side by side puts the title next to the content if there is space. */
    layout?: "stacked" | "side-by-side";
    spacing?: Size;
    surface?: "canvas" | "subtle" | "accent";
    children?: Snippet;
  }

  const id = $props.id();

  let {
    eyebrow,
    title,
    titleSize = "xl",
    description,
    layout = "stacked",
    spacing,
    surface,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<section
  class={cx("cf-section", className)}
  data-density={density}
  data-layout={layout === "side-by-side" ? layout : undefined}
  data-spacing={spacing}
  data-surface={surface}
  aria-labelledby={title && !rest["aria-label"] ? `cf-section-${id}-title` : undefined}
  {...rest}
>
  {#if eyebrow || title || description}
    <header class="cf-section__header">
      {#if eyebrow}<p class="cf-section__eyebrow">{eyebrow}</p>{/if}
      {#if title}<h2 class="cf-heading" data-size={titleSize} id={`cf-section-${id}-title`}>{title}</h2>{/if}
      {#if description}<p class="cf-text" data-tone="muted">{description}</p>{/if}
    </header>
  {/if}
  {#if layout === "side-by-side"}
    <div class="cf-section__content">{@render children?.()}</div>
  {:else}
    {@render children?.()}
  {/if}
</section>
