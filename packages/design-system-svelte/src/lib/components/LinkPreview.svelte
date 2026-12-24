<script lang="ts">
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, ImageSource } from "../types.js";

  interface Props extends Omit<HTMLAnchorAttributes, "title" | "children">, DensityProps {
    href: string;
    title: string;
    description?: string;
    /** Name of the site. */
    site?: string;
    image?: ImageSource;
    /** Opens the page in a new tab. */
    external?: boolean;
  }

  let {
    title,
    description,
    site,
    image,
    external = false,
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<a
  target={external ? "_blank" : undefined}
  rel={external ? "noopener noreferrer" : undefined}
  {...rest}
  class={cx("cf-link-preview", className)}
  data-density={density}
>
  {#if image}
    <img
      class="cf-link-preview__image"
      src={image.src}
      alt=""
      width={image.width}
      height={image.height}
      srcset={image.srcSet ?? image.srcset}
      sizes={image.sizes}
      loading="lazy"
      decoding="async"
    />
  {/if}
  <span class="cf-link-preview__content">
    <span class="cf-link-preview__title">{title}</span>
    {#if description}<span class="cf-link-preview__description">{description}</span>{/if}
    {#if site}<span class="cf-link-preview__site">{site}</span>{/if}
  </span>
</a>
