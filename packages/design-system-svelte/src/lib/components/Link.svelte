<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAnchorAttributes, DensityProps {
    external?: boolean;
    quiet?: boolean;
    underline?: "always" | "hover" | "none";
    children?: Snippet;
  }

  let {
    href,
    external = false,
    quiet = false,
    underline,
    children,
    density,
    class: className,
    target,
    rel,
    ...rest
  }: Props = $props();

  const isExternal = $derived(external || Boolean(href && /^(https?:)?\/\//.test(href)));
</script>

<a
  {href}
  class={cx("cf-link", className)}
  data-density={density}
  data-quiet={quiet || undefined}
  data-underline={underline}
  target={target ?? (external ? "_blank" : undefined)}
  rel={rel ?? (external ? "noreferrer" : undefined)}
  {...rest}
>
  {@render children?.()}{#if isExternal}<span class="cf-link__external" aria-hidden="true">{" ↗"}</span
    >{/if}{#if external}<span class="cf-visually-hidden">{" (opens in a new tab)"}</span>{/if}
</a>
