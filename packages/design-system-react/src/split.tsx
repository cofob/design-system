import { forwardRef } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface SplitProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  side: ReactNode;
  sidePosition?: "start" | "end";
  sideWidth?: string;
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
  /** Keeps the side column on the screen while the content scrolls. */
  sticky?: boolean;
  /** Place of the side column if there is no space next to the content. */
  narrowSide?: "stacked" | "hidden";
}

export const Split = forwardRef<HTMLDivElement, SplitProps>(function Split(
  {
    side,
    sidePosition = "start",
    sideWidth,
    gap = "lg",
    sticky = false,
    narrowSide = "stacked",
    density,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const sideColumn = <div className="cf-split__side">{side}</div>;
  return (
    <div
      ref={ref}
      className={cx("cf-split", className)}
      data-density={density}
      data-gap={gap}
      data-sticky={sticky || undefined}
      data-narrow-side={narrowSide === "hidden" ? narrowSide : undefined}
      style={sideWidth ? ({ "--cf-split-side-width": sideWidth, ...style } as CSSProperties) : style}
      {...props}
    >
      {sidePosition === "start" ? sideColumn : null}
      <div className="cf-split__content">{children}</div>
      {sidePosition === "end" ? sideColumn : null}
    </div>
  );
});
