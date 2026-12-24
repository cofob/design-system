import { forwardRef } from "react";
import type { HTMLAttributes } from "react";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface SwatchProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  /** CSS colors, next to each other in one sample. */
  colors: readonly string[];
}

/** A small sample of one or more colors before their name. */
export const Swatch = forwardRef<HTMLSpanElement, SwatchProps>(function Swatch(
  { colors, density, className, children, ...props },
  ref,
) {
  return (
    <span ref={ref} className={cx("cf-swatch", className)} data-density={density} {...props}>
      <span className="cf-swatch__colors" aria-hidden="true">
        {colors.map((color, index) => (
          <span key={index} style={{ background: color }} />
        ))}
      </span>
      {children}
    </span>
  );
});
