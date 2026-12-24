"use client";

import { forwardRef, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { getAriaKeyShortcuts, moveToggleFocus } from "@cofob/design-system-css";
import type { TooltipPlacement } from "@cofob/design-system-css";
import { useControllableState } from "./client-utils.js";
import { TooltipButton } from "./tooltip-button.js";
import type { DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface ToggleGroupItem {
  value: string;
  /** Visible text, or the accessible name when only the icon is visible. */
  label: string;
  icon?: ReactNode;
  /** Shortcut such as `mod+d`, for assistive technology and the tooltip. The button does not listen for it. */
  shortcut?: string;
  disabled?: boolean;
}

export interface ToggleGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">, DensityProps {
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

const none: readonly string[] = [];

/** Buttons that turn options on and off. Every button can be off; use SegmentedControl for exactly one value. */
export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(
  {
    label,
    items,
    value: controlledValue,
    defaultValue = none,
    multiple = false,
    iconOnly = false,
    tooltip = false,
    size = "md",
    disabled = false,
    onValueChange,
    density,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [focused, setFocused] = useState<string | null>(null);
  const enabled = items.filter((item) => !disabled && !item.disabled);
  const tabStop =
    enabled.find((item) => item.value === focused) ??
    enabled.find((item) => value.includes(item.value)) ??
    enabled[0];
  return (
    <div
      ref={ref}
      role="toolbar"
      className={cx("cf-toggle-group", className)}
      data-density={density}
      aria-label={label}
      data-size={size}
      {...props}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const item = moveToggleFocus(event.currentTarget, event.nativeEvent);
        if (item) setFocused(item.dataset.value ?? null);
      }}
    >
      {items.map((item) => {
        const pressed = value.includes(item.value);
        const isDisabled = disabled || item.disabled;
        const attributes = {
          type: "button" as const,
          className: "cf-toggle-group__item",
          "data-value": item.value,
          "data-icon-only": iconOnly || undefined,
          "aria-pressed": pressed,
          "aria-label": iconOnly ? item.label : undefined,
          "aria-keyshortcuts": getAriaKeyShortcuts(item.shortcut ?? "") || undefined,
          // A disabled button gets no focus and no pointer events, so only the browser can show its name.
          title: iconOnly && !(tooltip && !isDisabled) ? item.label : undefined,
          disabled: isDisabled,
          tabIndex: item === tabStop ? 0 : -1,
          onClick: () => {
            setFocused(item.value);
            setValue(
              pressed
                ? value.filter((entry) => entry !== item.value)
                : multiple
                  ? [...value, item.value]
                  : [item.value],
            );
          },
        };
        const content = (
          <>
            {item.icon ? (
              <span className="cf-toggle-group__icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            {iconOnly ? null : item.label}
          </>
        );
        return tooltip ? (
          <TooltipButton
            key={item.value}
            placement={tooltip === true ? "top" : tooltip}
            shortcut={item.shortcut}
            {...attributes}
          >
            {content}
          </TooltipButton>
        ) : (
          <button key={item.value} {...attributes}>
            {content}
          </button>
        );
      })}
    </div>
  );
});
