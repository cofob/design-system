import { forwardRef, useId } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface FieldLayoutProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Width of all labels, such as `8em`. */
  labelWidth?: string;
}

/** Puts the labels of the fields in it at the start of the line, or above the controls if it is narrow. */
export const FieldLayout = forwardRef<HTMLDivElement, FieldLayoutProps>(function FieldLayout(
  { labelWidth, density, className, style, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cx("cf-field-layout", className)}
      data-density={density}
      style={labelWidth ? ({ "--cf-field-label-width": labelWidth, ...style } as CSSProperties) : style}
      {...props}
    />
  );
});

export interface FieldRowProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Label of the group. Each control also needs its own name. */
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Button after the controls. */
  action?: ReactNode;
}

/** Several controls in one line with one label. */
export const FieldRow = forwardRef<HTMLDivElement, FieldRowProps>(function FieldRow(
  { label, hint, error, action, density, className, children, "aria-describedby": ariaDescribedBy, ...props },
  ref,
) {
  const id = useId();
  const messageId = error || hint ? `${id}-message` : undefined;
  return (
    <div
      ref={ref}
      className={cx("cf-field", "cf-field-row", className)}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={[ariaDescribedBy, messageId].filter(Boolean).join(" ") || undefined}
      data-density={density}
      data-invalid={Boolean(error) || undefined}
      {...props}
    >
      <span className="cf-field__label" id={`${id}-label`}>
        {label}
      </span>
      <div className="cf-field-row__controls">
        {children}
        {action ? <div className="cf-field-row__action">{action}</div> : null}
      </div>
      {error ? (
        <div className="cf-field__error" id={messageId} role="alert">
          {error}
        </div>
      ) : hint ? (
        <div className="cf-field__hint" id={messageId}>
          {hint}
        </div>
      ) : null}
    </div>
  );
});
