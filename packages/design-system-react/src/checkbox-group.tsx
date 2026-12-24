"use client";

import { forwardRef, useId } from "react";
import type { CSSProperties, FieldsetHTMLAttributes, FormEventHandler, ReactNode } from "react";
import { useChoiceReset } from "./client-utils.js";
import { FormErrorsContext, useFormError } from "./form-errors.js";
import { Checkbox } from "./static.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface CheckboxOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface CheckboxGroupProps
  extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue">, DensityProps {
  name: string;
  label: ReactNode;
  options?: readonly CheckboxOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  description?: ReactNode;
  error?: ReactNode;
  orientation?: "horizontal" | "vertical";
  /** Smallest width of a column. Vertical options then fill as many columns as there is space for. */
  minColumnWidth?: string;
  onValueChange?: (value: string[]) => void;
  onChange?: FormEventHandler<HTMLFieldSetElement>;
}

const noop = () => undefined;

function checkedValues(fieldset: HTMLFieldSetElement, name: string): string[] {
  return Array.from(fieldset.querySelectorAll<HTMLInputElement>("input[type='checkbox']")).flatMap((input) =>
    input.name === name && input.checked ? [input.value] : [],
  );
}

/** Selects any number of values from a labelled set of native checkboxes. */
export const CheckboxGroup = forwardRef<HTMLFieldSetElement, CheckboxGroupProps>(function CheckboxGroup(
  {
    name,
    label,
    options = [],
    value,
    defaultValue,
    description,
    error: ownError,
    orientation = "vertical",
    minColumnWidth,
    onValueChange,
    onChange,
    density,
    className,
    style,
    children,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const error = useFormError(name, ownError);
  const generatedId = useId();
  const descriptionId = description ? `${generatedId}-description` : undefined;
  const errorId = error ? `${generatedId}-error` : undefined;
  const setFieldset = useChoiceReset(ref, { name, value, onReset: (next) => onValueChange?.(next) });
  return (
    <fieldset
      ref={setFieldset}
      className={cx("cf-checkbox-group", className)}
      data-density={density}
      data-orientation={orientation}
      data-invalid={Boolean(error) || undefined}
      style={
        minColumnWidth
          ? ({ "--cf-checkbox-group-min-column": minColumnWidth, ...style } as CSSProperties)
          : style
      }
      aria-describedby={[ariaDescribedBy, errorId ?? descriptionId].filter(Boolean).join(" ") || undefined}
      {...props}
      onChange={(event) => {
        onChange?.(event);
        if (event.defaultPrevented) return;
        const target = event.target as unknown as HTMLInputElement;
        if (target.type !== "checkbox" || target.name !== name) return;
        const checked = checkedValues(event.currentTarget, name);
        // Selected values without a rendered option, such as filtered ones, stay selected.
        const rendered = new Set(
          Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input[type='checkbox']")).map(
            (input) => input.value,
          ),
        );
        onValueChange?.([...(value ?? []).filter((entry) => !rendered.has(entry)), ...checked]);
      }}
    >
      <legend className="cf-checkbox-group__legend">{label}</legend>
      {description ? (
        <div className="cf-checkbox-group__description" id={descriptionId}>
          {description}
        </div>
      ) : null}
      <div className="cf-checkbox-group__options">
        {options.map((option) => (
          <Checkbox
            key={option.value}
            name={name}
            value={option.value}
            label={option.label}
            description={option.description}
            disabled={option.disabled}
            checked={value === undefined ? undefined : value.includes(option.value)}
            // The fieldset handles changes. React warns about a checked input without its own handler.
            onChange={noop}
            defaultChecked={value === undefined ? (defaultValue?.includes(option.value) ?? false) : undefined}
          />
        ))}
        {/* The group shows the error of its name, not each checkbox. */}
        <FormErrorsContext.Provider value={null}>{children}</FormErrorsContext.Provider>
      </div>
      {error ? (
        <div className="cf-checkbox-group__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
    </fieldset>
  );
});
