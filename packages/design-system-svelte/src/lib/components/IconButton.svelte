<script lang="ts">
  import { getAriaKeyShortcuts, getBadgeName, getBadgeText } from "@cofob/design-system-css";
  import type { TooltipPlacement } from "@cofob/design-system-css";
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
  import { buttonTooltip, cx, linkAttributes, loadingButton } from "../internal.js";
  import type { ButtonVariant, DensityProps, Size, Tone } from "../types.js";

  interface Props
    extends
      Omit<HTMLButtonAttributes, "children" | "aria-label">,
      Pick<HTMLAnchorAttributes, "href" | "target" | "rel" | "download">,
      DensityProps {
    label: string;
    variant?: ButtonVariant;
    size?: Size | "xs";
    tone?: Tone;
    loading?: boolean;
    /** Count, or true for a dot. Zero shows nothing. */
    badge?: number | boolean;
    badgeLabel?: string;
    /** Shows the label and the shortcut as a tooltip, on this side of the button. True is `top`. */
    tooltip?: boolean | TooltipPlacement;
    /** Shortcut such as `mod+d`, for assistive technology and the tooltip. The button does not listen for it. */
    shortcut?: string;
    children?: Snippet;
  }

  let {
    label,
    variant = "secondary",
    size = "md",
    tone,
    loading = false,
    badge,
    badgeLabel,
    tooltip = false,
    shortcut,
    children,
    disabled = false,
    type = "button",
    title,
    density,
    class: className,
    ...rest
  }: Props = $props();

  // A disabled button gets no focus and no pointer events, so only the browser can show its name.
  const name = $derived(getBadgeName(label, badge, badgeLabel));
</script>

<svelte:element
  this={rest.href == null ? "button" : "a"}
  {type}
  class={cx("cf-icon-button", className)}
  data-density={density}
  data-variant={variant === "secondary" ? undefined : variant}
  data-size={size}
  data-tone={variant === "danger" ? "danger" : tone}
  data-loading={loading || undefined}
  data-badge={getBadgeText(badge) ?? undefined}
  {disabled}
  aria-disabled={loading || undefined}
  aria-label={name}
  aria-busy={loading || undefined}
  title={title ?? (tooltip && !disabled ? undefined : name)}
  aria-keyshortcuts={getAriaKeyShortcuts(shortcut ?? "") || undefined}
  {...rest}
  {...linkAttributes(rest.href, disabled, loading)}
  use:loadingButton
  use:buttonTooltip={{ tooltip, shortcut }}
>
  {#if loading}<span class="cf-button__spinner" aria-hidden="true"></span>{:else}<span
      class="cf-icon"
      aria-hidden="true">{@render children?.()}</span
    >{/if}
</svelte:element>
