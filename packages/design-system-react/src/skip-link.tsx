"use client";

import type { AnchorHTMLAttributes } from "react";
import { followSkipLink } from "@cofob/design-system-css";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface SkipLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement>, DensityProps {
  targetId?: string;
}

export function SkipLink({
  targetId = "main-content",
  density,
  className,
  children = "Skip to content",
  onClick,
  ...props
}: SkipLinkProps) {
  return (
    <a
      className={cx("cf-skip-link", className)}
      data-density={density}
      href={`#${targetId}`}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        followSkipLink(event.nativeEvent);
      }}
    >
      {children}
    </a>
  );
}
