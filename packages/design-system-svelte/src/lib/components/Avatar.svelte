<script lang="ts">
  import { getBadgeName, getBadgeText } from "@cofob/design-system-css";
  import type { HTMLAttributes, HTMLImgAttributes } from "svelte/elements";
  import { avatarInitials, cx } from "../internal.js";
  import type { DensityProps, ImageSource, Size } from "../types.js";

  interface Props extends HTMLAttributes<HTMLSpanElement>, DensityProps {
    image?: ImageSource;
    name: string;
    alt?: string;
    size?: Size;
    loading?: "eager" | "lazy";
    referrerpolicy?: HTMLImgAttributes["referrerpolicy"];
    /** Count, or true for a dot. Zero shows nothing. */
    badge?: number | boolean;
    badgeLabel?: string;
  }

  let {
    image,
    name,
    alt = image?.alt ?? name,
    size = "md",
    loading = "lazy",
    referrerpolicy = "no-referrer",
    badge,
    badgeLabel,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const initials = $derived(avatarInitials(name));
  const text = $derived(getBadgeName(alt, badge, badgeLabel));
</script>

<span
  class={cx("cf-avatar", className)}
  data-density={density}
  data-size={size}
  data-badge={getBadgeText(badge) ?? undefined}
  role={!image && text ? "img" : undefined}
  aria-label={!image && text ? text : undefined}
  aria-hidden={!text ? "true" : undefined}
  {...rest}
>
  {#if image}
    <img
      src={image.src}
      alt={text}
      width={image.width}
      height={image.height}
      srcset={image.srcSet ?? image.srcset}
      sizes={image.sizes}
      {loading}
      decoding="async"
      {referrerpolicy}
    />
  {:else}
    {initials}
  {/if}
</span>
