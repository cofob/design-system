<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
  import { cx, linkAttributes, loadingButton } from "../internal.js";
  import type { ButtonVariant, DensityProps, Size, Tone } from "../types.js";

  interface Props
    extends
      Omit<HTMLButtonAttributes, "children">,
      Pick<HTMLAnchorAttributes, "href" | "target" | "rel" | "download">,
      DensityProps {
    variant?: ButtonVariant;
    size?: Size;
    tone?: Tone;
    loading?: boolean;
    fullWidth?: boolean;
    children?: Snippet;
    leading?: Snippet;
    trailing?: Snippet;
  }

  let {
    variant = "primary",
    size = "md",
    tone,
    loading = false,
    fullWidth = false,
    children,
    leading,
    trailing,
    disabled = false,
    type = "button",
    density,
    class: className,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={rest.href == null ? "button" : "a"}
  {type}
  class={cx("cf-button", className)}
  data-density={density}
  data-variant={variant}
  data-size={size}
  data-tone={variant === "danger" ? "danger" : tone}
  data-loading={loading || undefined}
  data-full-width={fullWidth || undefined}
  {disabled}
  aria-disabled={loading || undefined}
  aria-busy={loading || undefined}
  {...rest}
  {...linkAttributes(rest.href, disabled, loading)}
  use:loadingButton
>
  {#if loading}<span class="cf-button__spinner" aria-hidden="true"
    ></span>{:else if leading}{@render leading()}{/if}
  <span class="cf-button__label">{@render children?.()}</span>
  {#if !loading && trailing}{@render trailing()}{/if}
</svelte:element>
