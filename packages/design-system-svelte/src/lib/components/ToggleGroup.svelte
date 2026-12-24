<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { getAriaKeyShortcuts, moveToggleFocus } from "@cofob/design-system-css";
  import type { TooltipPlacement } from "@cofob/design-system-css";
  import { buttonTooltip, cx } from "../internal.js";
  import type { DensityProps, Size, ToggleGroupItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Accessible name of the group. */
    label: string;
    items: readonly ToggleGroupItem[];
    value?: readonly string[];
    defaultValue?: readonly string[];
    /** Allows more than one pressed button. */
    multiple?: boolean;
    /** Shows the icons only. */
    iconOnly?: boolean;
    /** Shows the labels of icons and the shortcuts as tooltips, on this side of the buttons. True is `top`. */
    tooltip?: boolean | TooltipPlacement;
    size?: Size | "xs";
    disabled?: boolean;
    onValueChange?: (value: readonly string[]) => void;
  }

  let {
    label,
    items,
    defaultValue = [],
    value = $bindable(defaultValue),
    multiple = false,
    iconOnly = false,
    tooltip = false,
    size = "md",
    disabled = false,
    onValueChange,
    density,
    class: className,
    onkeydown,
    ...rest
  }: Props = $props();

  let focused = $state<string | undefined>();
  const enabled = $derived(items.filter((item) => !disabled && !item.disabled));
  const tabStop = $derived(
    enabled.find((item) => item.value === focused) ??
      enabled.find((item) => value.includes(item.value)) ??
      enabled[0],
  );

  function toggle(item: ToggleGroupItem) {
    focused = item.value;
    value = value.includes(item.value)
      ? value.filter((entry) => entry !== item.value)
      : multiple
        ? [...value, item.value]
        : [item.value];
    onValueChange?.(value);
  }
</script>

<!-- The buttons take the focus, and the toolbar only handles their arrow keys. -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
  role="toolbar"
  class={cx("cf-toggle-group", className)}
  data-density={density}
  aria-label={label}
  data-size={size}
  {...rest}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (event.defaultPrevented) return;
    const item = moveToggleFocus(event.currentTarget, event);
    if (item) focused = item.dataset.value;
  }}
>
  {#each items as item (item.value)}
    <button
      type="button"
      class="cf-toggle-group__item"
      data-value={item.value}
      data-icon-only={iconOnly || undefined}
      aria-pressed={value.includes(item.value)}
      aria-label={iconOnly ? item.label : undefined}
      aria-keyshortcuts={getAriaKeyShortcuts(item.shortcut ?? "") || undefined}
      title={iconOnly && !(tooltip && !disabled && !item.disabled) ? item.label : undefined}
      disabled={disabled || item.disabled}
      tabindex={item === tabStop ? 0 : -1}
      onclick={() => toggle(item)}
      use:buttonTooltip={{ tooltip, shortcut: item.shortcut }}
    >
      {#if item.icon}<span class="cf-toggle-group__icon" aria-hidden="true">{@render item.icon()}</span
        >{/if}{#if !iconOnly}{item.label}{/if}
    </button>
  {/each}
</div>
