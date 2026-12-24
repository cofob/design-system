<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { createScrollFocusController } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "title">, DensityProps {
    /** Heading in the bar. It also names the panel. */
    title?: string;
    headingLevel?: 2 | 3 | 4;
    /** Second line below the title, such as a state. */
    description?: string | Snippet;
    /** Content before the title, such as an avatar or a button that goes back. */
    leading?: Snippet;
    /** Controls in the bar after the title, such as a search field. */
    toolbar?: Snippet;
    /** Buttons at the end of the bar. */
    actions?: Snippet;
    /** Content below the part that scrolls, such as a StatusBar or an input. */
    footer?: Snippet;
    padding?: "none" | "md";
    /** Set to false if the content scrolls itself. One child then fills the panel. */
    scrollable?: boolean;
    children?: Snippet;
  }

  const id = $props.id();

  let {
    title,
    headingLevel = 2,
    description,
    leading,
    toolbar,
    actions,
    footer,
    padding = "md",
    scrollable = true,
    density,
    class: className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    ...rest
  }: Props = $props();

  const titleId = `cf-panel-${id}-title`;
  let body: HTMLDivElement;

  $effect(() => {
    if (!scrollable) return;
    const controller = createScrollFocusController(body);
    return () => controller.destroy();
  });
</script>

{#snippet heading()}
  {#if title}<svelte:element this={`h${headingLevel}`} class="cf-panel__title" id={titleId}
      >{title}</svelte:element
    >{/if}
{/snippet}

<section
  class={cx("cf-panel", className)}
  data-density={density}
  data-padding={padding}
  data-scrollable={scrollable}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby ?? (title && !ariaLabel ? titleId : undefined)}
  {...rest}
>
  {#if title || description || leading || toolbar || actions}
    <div class="cf-panel__bar">
      {#if leading}<div class="cf-panel__leading">{@render leading()}</div>{/if}
      {#if description}
        <div class="cf-panel__heading">
          {@render heading()}
          <p class="cf-panel__description">
            {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
          </p>
        </div>
      {:else}
        {@render heading()}
      {/if}
      {#if toolbar}<div class="cf-panel__toolbar">{@render toolbar()}</div>{/if}
      {#if actions}<div class="cf-panel__actions">{@render actions()}</div>{/if}
    </div>
  {/if}
  <div class="cf-panel__body" bind:this={body}>{@render children?.()}</div>
  {#if footer}<div class="cf-panel__footer">{@render footer()}</div>{/if}
</section>
