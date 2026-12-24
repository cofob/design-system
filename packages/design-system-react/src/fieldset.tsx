import { forwardRef, useId } from "react";
import type { FieldsetHTMLAttributes, ReactNode } from "react";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface FieldsetProps extends FieldsetHTMLAttributes<HTMLFieldSetElement>, DensityProps {
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
}

/** Groups different fields that belong together. */
export const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { label, description, error, density, className, children, "aria-describedby": ariaDescribedBy, ...props },
  ref,
) {
  const generatedId = useId();
  const descriptionId = description ? `${generatedId}-description` : undefined;
  const errorId = error ? `${generatedId}-error` : undefined;
  return (
    <fieldset
      ref={ref}
      className={cx("cf-fieldset", className)}
      data-density={density}
      data-invalid={Boolean(error) || undefined}
      aria-describedby={[ariaDescribedBy, errorId ?? descriptionId].filter(Boolean).join(" ") || undefined}
      {...props}
    >
      <legend className="cf-fieldset__legend">{label}</legend>
      {description ? (
        <div className="cf-fieldset__description" id={descriptionId}>
          {description}
        </div>
      ) : null}
      {error ? (
        <div className="cf-fieldset__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
      <div className="cf-fieldset__content">{children}</div>
    </fieldset>
  );
});
