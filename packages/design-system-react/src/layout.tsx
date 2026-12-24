import { forwardRef } from "react";
import type { CSSProperties, ForwardedRef, HTMLAttributes } from "react";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface GridProps extends HTMLAttributes<HTMLElement>, DensityProps {
  as?: "div" | "ul" | "ol";
  /** Largest number of columns. Columns drop when they would be narrower than `minColumnWidth`. */
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  minColumnWidth?: string;
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
  align?: "start" | "center" | "end" | "stretch";
}

export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(
  { as = "div", columns, minColumnWidth, gap = "md", align = "stretch", density, className, style, ...props },
  ref,
) {
  const Component = as as "div";
  return (
    <Component
      ref={ref as ForwardedRef<HTMLDivElement>}
      className={cx("cf-grid", className)}
      data-density={density}
      data-columns={columns}
      data-gap={gap}
      data-align={align}
      style={minColumnWidth ? ({ "--cf-grid-min-column": minColumnWidth, ...style } as CSSProperties) : style}
      {...props}
    />
  );
});

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  label: string;
  orientation?: "horizontal" | "vertical";
  attached?: boolean;
}

export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { label, orientation = "horizontal", attached = false, density, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cx("cf-button-group", className)}
      data-density={density}
      role="group"
      aria-label={label}
      data-orientation={orientation}
      data-attached={attached || undefined}
      {...props}
    />
  );
});

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLElement> {
  as?: "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** Shows the content while it, or an element inside it, has focus. */
  focusable?: boolean;
}

export const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(function VisuallyHidden(
  { as = "span", focusable = false, className, ...props },
  ref,
) {
  const Component = as as "span";
  return (
    <Component
      ref={ref}
      className={cx("cf-visually-hidden", className)}
      data-focusable={focusable || undefined}
      {...props}
    />
  );
});
