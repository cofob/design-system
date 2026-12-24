"use client";

import { createButtonTooltipController } from "@cofob/design-system-css";
import type { TooltipPlacement } from "@cofob/design-system-css";
import { forwardRef, useEffect } from "react";
import type { ButtonHTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";

export interface TooltipButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  component?: "button";
  placement: TooltipPlacement;
  shortcut: string | undefined;
}

/** Internal part of IconButton and ToggleGroup: a button that shows its name and shortcut as a tooltip. */
export const TooltipButton = forwardRef<HTMLButtonElement, TooltipButtonProps>(function TooltipButton(
  { component: Component = "button", placement, shortcut, ...props },
  forwardedRef,
) {
  const [ref, setRef] = useMergedRef(forwardedRef);
  useEffect(() => {
    if (!ref.current) return;
    const controller = createButtonTooltipController(ref.current, {
      placement,
      ...(shortcut === undefined ? {} : { shortcut }),
    });
    return () => controller.destroy();
  }, [ref, Component, placement, shortcut]);
  return <Component ref={setRef} {...props} />;
});
