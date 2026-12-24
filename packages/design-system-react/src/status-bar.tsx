"use client";

import { createStatusBarController } from "@cofob/design-system-css";
import { forwardRef, useEffect, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface StatusBarProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Accessible name. */
  label?: string;
  /** Items at the end. They stay when the others have no space. */
  end?: ReactNode;
}

/** Short facts in one line. If there is no space, the last items of `children` disappear first. */
export const StatusBar = forwardRef<HTMLDivElement, StatusBarProps>(function StatusBar(
  { label = "Status", end, density, className, children, ...props },
  ref,
) {
  const itemsRef = useRef<HTMLDivElement>(null);
  const hasEnd = Boolean(end);
  useEffect(() => {
    const controller = createStatusBarController(itemsRef.current!.parentElement!);
    return () => controller.destroy();
  }, [hasEnd]);
  return (
    <div
      ref={ref}
      className={cx("cf-status-bar", className)}
      role="group"
      aria-label={label}
      data-density={density}
      {...props}
    >
      <div ref={itemsRef} className="cf-status-bar__items">
        {children}
      </div>
      {hasEnd ? <div className="cf-status-bar__end">{end}</div> : null}
    </div>
  );
});
