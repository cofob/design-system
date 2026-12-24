"use client";

import { forwardRef, useId, useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { normalizeHexColor } from "@cofob/design-system-css";
import { useFormReset, useMergedRef, useValueCommit } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import type { DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface ColorFieldProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue">,
    DensityProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: Size;
  /** `#rrggbb`. An empty string is an empty field. */
  value?: string;
  defaultValue?: string;
  /** Receives `#rrggbb` for each change in the color picker and for finished text, and "" when cleared. */
  onValueChange?: (value: string) => void;
  /** Receives the color once at the end of a change. It follows `onValueChange`. */
  onValueCommit?: (value: string) => void;
  /** Name of the color picker. The field label comes before it. */
  pickerLabel?: string;
  containerClassName?: string;
}

/** The color picker of the browser and a text input for the hexadecimal value. */
export const ColorField = forwardRef<HTMLInputElement, ColorFieldProps>(function ColorField(
  {
    label,
    hint,
    error: ownError,
    size = "md",
    density,
    value: controlledValue,
    defaultValue = "",
    onValueChange,
    onValueCommit,
    pickerLabel = "Color picker",
    containerClassName,
    className,
    id,
    name,
    required,
    disabled,
    readOnly,
    onChange,
    onBlur,
    onKeyDown,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const error = useFormError(name, ownError);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const given = controlledValue ?? ownValue;
  const value = normalizeHexColor(given) ?? "";
  // Text that is being edited. It is not reported until it is committed.
  const [draft, setDraft] = useState<string | null>(null);
  const [initialValue] = useState(value);
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  const pickerRef = useRef<HTMLInputElement>(null);
  const writing = useRef(false);
  const generatedId = useId();
  const inputId = id ?? `cf-color-field-${generatedId}`;
  const pickerId = `${inputId}-picker`;
  const labelId = label ? `${inputId}-label` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  const commits = useValueCommit(pickerRef, onValueCommit, () => {
    writing.current = true;
    inputRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
    writing.current = false;
  });
  const report = (next: string) => {
    if (next === value) return;
    commits.change(value, next);
    if (controlledValue === undefined) setOwnValue(next);
    onValueChange?.(next);
  };
  /** Writes through the native setter, so React and form listeners see the same events as for typing. */
  const write = (next: string, finished: boolean) => {
    const input = inputRef.current;
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, next);
    writing.current = true;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (finished) input.dispatchEvent(new Event("change", { bubbles: true }));
    writing.current = false;
    setDraft(null);
    report(next);
  };
  const settle = () => {
    if (draft !== null) {
      // Text that is not a color returns to the last one.
      const next = draft.trim() === "" ? "" : (normalizeHexColor(draft) ?? value);
      if (next !== draft) write(next, true);
      else report(next);
      setDraft(null);
    }
    commits.commit();
  };
  useFormReset(inputRef, () => {
    write(initialValue, true);
    commits.commit();
  });

  return (
    <div
      className={cx("cf-field", "cf-color-field", containerClassName)}
      data-density={density}
      data-invalid={Boolean(error) || undefined}
    >
      {label ? (
        <label className="cf-field__label" id={labelId} htmlFor={inputId}>
          {label}
          {required ? (
            <span className="cf-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <span className="cf-input cf-color-field__control" data-size={size}>
        <span className="cf-input__leading">
          <input
            ref={pickerRef}
            type="color"
            className="cf-color-field__picker"
            id={pickerId}
            aria-label={ariaLabel ? `${ariaLabel} ${pickerLabel}` : pickerLabel}
            aria-labelledby={labelId ? `${labelId} ${pickerId}` : undefined}
            disabled={disabled || readOnly}
            data-empty={value === "" ? "" : undefined}
            value={value || "#000000"}
            onChange={(event) => write(event.currentTarget.value, false)}
          />
        </span>
        <input
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error) || undefined}
          {...props}
          ref={setInput}
          id={inputId}
          className={cx("cf-color-field__input", className)}
          type="text"
          name={name}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          value={draft ?? value}
          aria-label={ariaLabel}
          aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            onChange?.(event);
            if (!event.defaultPrevented && !writing.current) setDraft(event.currentTarget.value);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            settle();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            if (event.key === "Enter") settle();
            else if (event.key === "Escape" && draft !== null) {
              // The same key must not also close a dialog around the field.
              event.preventDefault();
              setDraft(null);
            }
          }}
        />
      </span>
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : hint ? (
        <div className="cf-field__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
    </div>
  );
});
