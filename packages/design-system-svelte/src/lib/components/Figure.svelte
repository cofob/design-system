<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    caption?: string | Snippet;
    /** Printed after `label`, for example `Figure 3.` */
    number?: number | string;
    label?: string;
    credit?: string | Snippet;
    captionPosition?: "top" | "bottom";
    children?: Snippet;
  }

  let {
    caption,
    number,
    label = "Figure",
    credit,
    captionPosition = "bottom",
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();
  const numbered = $derived(number !== undefined && number !== "");
  const captioned = $derived(Boolean(caption || numbered || credit));
</script>

{#snippet captionContent()}
  {#if numbered}<span class="cf-figure__label">{`${label} ${number}.`}</span>{/if}
  {#if typeof caption === "string"}{caption}{:else}{@render caption?.()}{/if}
  {#if credit}<span class="cf-figure__credit"
      >{#if typeof credit === "string"}{credit}{:else}{@render credit()}{/if}</span
    >{/if}
{/snippet}

<figure class={cx("cf-figure", className)} data-density={density} {...rest}>
  {#if captioned && captionPosition === "top"}
    <figcaption class="cf-figure__caption">{@render captionContent()}</figcaption>
  {/if}
  {@render children?.()}
  {#if captioned && captionPosition === "bottom"}
    <figcaption class="cf-figure__caption">{@render captionContent()}</figcaption>
  {/if}
</figure>
