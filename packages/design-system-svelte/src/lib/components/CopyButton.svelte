<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { createCopyAction } from "@cofob/design-system-css";
  import type { CopyAction, CopyState } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { ButtonVariant, DensityProps, Size } from "../types.js";

  interface Props extends Omit<HTMLButtonAttributes, "value" | "children">, DensityProps {
    /** Exact text written to the clipboard. */
    value: string;
    copyLabel?: string;
    copiedLabel?: string;
    copyErrorLabel?: string;
    /** Live-region message after a successful copy. */
    copiedMessage?: string;
    /** Live-region message after a failed copy. */
    copyErrorMessage?: string;
    copyResetAfter?: number;
    /** Shows only the icon. The label stays the accessible name. */
    iconOnly?: boolean;
    variant?: ButtonVariant;
    size?: Size;
    onCopyStateChange?: (state: CopyState) => void;
    containerClass?: string;
  }

  let {
    value,
    copyLabel = "Copy",
    copiedLabel = "Copied",
    copyErrorLabel = "Try again",
    copiedMessage = "Copied to clipboard.",
    copyErrorMessage = "Could not copy to clipboard.",
    copyResetAfter = 1800,
    iconOnly = false,
    variant = "secondary",
    size = "md",
    density,
    onCopyStateChange,
    containerClass,
    class: className,
    type = "button",
    onclick,
    ...rest
  }: Props = $props();

  let copyState = $state<CopyState>("idle");
  let action: CopyAction | undefined;
  const label = $derived(
    copyState === "copied" ? copiedLabel : copyState === "error" ? copyErrorLabel : copyLabel,
  );

  $effect(() => {
    const current = createCopyAction({
      copiedDuration: copyResetAfter,
      onStateChange(next) {
        copyState = next;
        onCopyStateChange?.(next);
      },
    });
    action = current;
    return () => {
      current.destroy();
      copyState = "idle";
    };
  });
</script>

<span class={cx("cf-copy-button", containerClass)} data-density={density} data-cf-copy-scope>
  <button
    {...rest}
    {type}
    class={cx("cf-button", className)}
    data-variant={variant}
    data-size={size}
    data-icon-only={iconOnly || undefined}
    data-copy-state={copyState}
    data-cf-copy-button
    data-cf-copy-managed="true"
    onclick={(event) => {
      onclick?.(event);
      if (!event.defaultPrevented) void action?.copy(value);
    }}
  >
    <span class="cf-copy-button__icon" aria-hidden="true"></span>
    <span class={cx("cf-copy-button__label", iconOnly && "cf-visually-hidden")} data-cf-copy-label
      >{label}</span
    >
  </button>
  <span class="cf-visually-hidden" aria-live="polite" data-cf-copy-status
    >{copyState === "copied" ? copiedMessage : copyState === "error" ? copyErrorMessage : ""}</span
  >
</span>
