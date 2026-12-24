"use client";

import { forwardRef, useId } from "react";
import type { FieldsetHTMLAttributes, FormEventHandler, ReactNode } from "react";
import { Radio } from "./choice.js";
import { useChoiceReset } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps
  extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange">, DensityProps {
  name: string;
  label: ReactNode;
  options?: readonly RadioOption[];
  value?: string;
  defaultValue?: string;
  description?: ReactNode;
  error?: ReactNode;
  orientation?: "horizontal" | "vertical";
  onValueChange?: (value: string) => void;
  onChange?: FormEventHandler<HTMLFieldSetElement>;
}

export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(function RadioGroup(
  {
    name,
    label,
    options = [],
    value,
    defaultValue,
    description,
    error: ownError,
    orientation = "vertical",
    onValueChange,
    onChange,
    density,
    className,
    children,
    disabled,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const error = useFormError(name, ownError);
  const baseId = useId();
  const reportsChanges = Boolean(onChange || onValueChange);
  const descriptionId = description ? `${baseId}-description` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const setFieldset = useChoiceReset(forwardedRef, {
    name,
    value: value === undefined ? undefined : [value],
    onReset: ([next = ""]) => onValueChange?.(next),
  });
  return (
    <fieldset
      ref={setFieldset}
      className={cx("cf-radio-group", className)}
      data-density={density}
      data-orientation={orientation}
      data-invalid={Boolean(error) || undefined}
      disabled={disabled}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={[ariaDescribedBy, errorId ?? descriptionId].filter(Boolean).join(" ") || undefined}
      onChange={
        reportsChanges
          ? (event) => {
              onChange?.(event);
              if (event.defaultPrevented) return;
              const target = event.target as unknown as HTMLInputElement;
              if (target.type === "radio" && target.name === name) onValueChange?.(target.value);
            }
          : undefined
      }
      {...props}
    >
      <legend className="cf-radio-group__legend">{label}</legend>
      {description ? (
        <div className="cf-radio-group__description" id={descriptionId}>
          {description}
        </div>
      ) : null}
      <div className="cf-radio-group__options">
        {options.map((option) => (
          <Radio
            key={option.value}
            name={name}
            value={option.value}
            label={option.label}
            description={option.description}
            disabled={option.disabled}
            checked={value === undefined ? undefined : value === option.value}
            defaultChecked={value === undefined ? defaultValue === option.value : undefined}
            // The fieldset owns change reporting; React still expects a handler on controlled inputs.
            onChange={value !== undefined && reportsChanges ? () => undefined : undefined}
          />
        ))}
        {children}
      </div>
      {error ? (
        <div className="cf-radio-group__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
    </fieldset>
  );
});
