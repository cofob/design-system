<script lang="ts">
  import type { HTMLImgAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { ImageSource } from "../types.js";

  interface Props extends Omit<HTMLImgAttributes, "src" | "alt" | "width" | "height" | "srcset" | "sizes"> {
    image: ImageSource;
    alt?: string;
    /** Replaces the color of a single-color emoji with the text color. */
    repaint?: boolean;
  }

  let {
    image,
    alt = image.alt,
    repaint = false,
    class: className,
    style,
    loading = "lazy",
    referrerpolicy = "no-referrer",
    ...rest
  }: Props = $props();
</script>

{#snippet emoji(root: Pick<Props, "class" | "style">)}
  <img
    {...root}
    src={image.src}
    {alt}
    width={image.width}
    height={image.height}
    srcset={image.srcSet ?? image.srcset}
    sizes={image.sizes}
    {loading}
    decoding="async"
    {referrerpolicy}
    {...rest}
  />
{/snippet}

{#if repaint}
  <span class={cx("cf-inline-emoji", className)} {style} data-repaint="true">{@render emoji({})}</span>
{:else}
  {@render emoji({ class: cx("cf-inline-emoji", className), style })}
{/if}
