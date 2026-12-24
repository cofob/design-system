"use client";

import { forwardRef, useId } from "react";
import type { FieldsetHTMLAttributes, FormEventHandler, ReactNode } from "react";
import { useChoiceReset } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import type { DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface SegmentedControlOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue">, DensityProps {
  label: ReactNode;
  /** Two to five short choices. Use Select or RadioGroup for more or longer ones. */
  options: readonly SegmentedControlOption[];
  /** Radio name submitted with the form. Generated when omitted. */
  name?: string;
  value?: string;
  defaultValue?: string;
  size?: Size;
  fullWidth?: boolean;
  /** Keeps the group name for assistive technology and hides it visually. */
  labelHidden?: boolean;
  onValueChange?: (value: string) => void;
  onChange?: FormEventHandler<HTMLFieldSetElement>;
}

const noop = () => undefined;

/** Selects one value from a short, always visible set. It does not own panels; use Tabs for those. */
export const SegmentedControl = forwardRef<HTMLFieldSetElement, SegmentedControlProps>(
  function SegmentedControl(
    {
      label,
      options,
      name,
      value,
      defaultValue,
      size = "md",
      fullWidth = false,
      labelHidden = false,
      onValueChange,
      onChange,
      density,
      className,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const generatedName = useId();
    const groupName = name ?? generatedName;
    const error = useFormError(name);
    const errorId = error ? `${generatedName}-error` : undefined;
    const setFieldset = useChoiceReset(ref, {
      name: groupName,
      value: value === undefined ? undefined : [value],
      onReset: ([next = ""]) => onValueChange?.(next),
    });
    return (
      <fieldset
        ref={setFieldset}
        className={cx("cf-segmented-control", className)}
        data-density={density}
        data-size={size}
        data-full-width={fullWidth || undefined}
        data-invalid={Boolean(error) || undefined}
        aria-describedby={[ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined}
        {...props}
        onChange={(event) => {
          onChange?.(event);
          if (event.defaultPrevented) return;
          const target = event.target as unknown as HTMLInputElement;
          if (target.type === "radio" && target.name === groupName) onValueChange?.(target.value);
        }}
      >
        <legend className={cx("cf-segmented-control__legend", labelHidden && "cf-visually-hidden")}>
          {label}
        </legend>
        <div className="cf-segmented-control__options">
          {options.map((option) => (
            <label className="cf-segmented-control__option" key={option.value}>
              <input
                type="radio"
                name={groupName}
                value={option.value}
                disabled={option.disabled}
                checked={value === undefined ? undefined : value === option.value}
                // The fieldset handles changes. React warns about a checked input without its own handler.
                onChange={noop}
                defaultChecked={value === undefined ? defaultValue === option.value : undefined}
              />
              <span className="cf-segmented-control__label">{option.label}</span>
            </label>
          ))}
        </div>
        {error ? (
          <div className="cf-field__error" id={errorId} role="alert">
            {error}
          </div>
        ) : null}
      </fieldset>
    );
  },
);
