"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes } from "react";
import { createCopyAction } from "@cofob/design-system-css";
import type { CopyAction, CopyState } from "@cofob/design-system-css";
import type { ButtonVariant, DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface CopyButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "children">, DensityProps {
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
  containerClassName?: string;
}

/** Copies one value and reports the result visibly and in a polite live region. */
export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(function CopyButton(
  {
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
    containerClassName,
    className,
    onClick,
    type = "button",
    ...props
  },
  ref,
) {
  const [state, setState] = useState<CopyState>("idle");
  const actionRef = useRef<CopyAction | null>(null);
  const onStateChangeRef = useRef(onCopyStateChange);
  useEffect(() => {
    onStateChangeRef.current = onCopyStateChange;
  });
  useEffect(() => {
    const action = createCopyAction({
      copiedDuration: copyResetAfter,
      onStateChange(next) {
        setState(next);
        onStateChangeRef.current?.(next);
      },
    });
    actionRef.current = action;
    return () => {
      action.destroy();
      setState("idle");
    };
  }, [copyResetAfter]);

  const label = state === "copied" ? copiedLabel : state === "error" ? copyErrorLabel : copyLabel;
  return (
    <span className={cx("cf-copy-button", containerClassName)} data-density={density} data-cf-copy-scope>
      <button
        {...props}
        ref={ref}
        type={type}
        className={cx("cf-button", className)}
        data-variant={variant}
        data-size={size}
        data-icon-only={iconOnly || undefined}
        data-copy-state={state}
        data-cf-copy-button
        data-cf-copy-managed="true"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void actionRef.current?.copy(value);
        }}
      >
        <span className="cf-copy-button__icon" aria-hidden="true" />
        <span className={cx("cf-copy-button__label", iconOnly && "cf-visually-hidden")} data-cf-copy-label>
          {label}
        </span>
      </button>
      <span className="cf-visually-hidden" aria-live="polite" data-cf-copy-status>
        {state === "copied" ? copiedMessage : state === "error" ? copyErrorMessage : ""}
      </span>
    </span>
  );
});
