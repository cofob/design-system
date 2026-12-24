"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import {
  calculateNumber,
  createNumberScrubController,
  moveNumber,
  numberKeySteps,
  numberValueText,
  settleNumber,
} from "@cofob/design-system-css";
import { useFormReset, useMergedRef, useValueCommit } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import type { DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface NumberFieldProps
  extends
    Omit<
      InputHTMLAttributes<HTMLInputElement>,
      "type" | "size" | "value" | "defaultValue" | "min" | "max" | "step"
    >,
    DensityProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: Size;
  /** Controlled value. Null is an empty field. */
  value?: number | null;
  defaultValue?: number | null;
  min?: number;
  max?: number;
  step?: number | "any";
  /** Receives in-range numbers while typing, the clamped number on blur or Enter, and null when cleared. */
  onValueChange?: (value: number | null) => void;
  /** Receives the number once at the end of a change: a drag, a key press, or typing. It follows `onValueChange`. */
  onValueCommit?: (value: number | null) => void;
  /** Short decoration before the number, such as X or an icon. The label must say the same. */
  leading?: ReactNode;
  /** Unit after the number, such as ° or mm. Screen readers read it with the number. */
  unit?: string;
  /** Changes the number when the person drags the label or the leading content. */
  scrub?: boolean;
  /** Accepts calculations such as `1.5/2`. The input is then a text input with the role of a number field. */
  calculate?: boolean;
  /** Largest number of decimals that the field shows and reports. */
  maximumFractionDigits?: number;
  /** Shows that the field stands for several different values. Steps start from `value`. */
  mixed?: boolean;
  mixedLabel?: string;
  showStepButtons?: boolean;
  decrementLabel?: string;
  incrementLabel?: string;
  containerClassName?: string;
}

function parse(text: string): number | null {
  return text === "" || !Number.isFinite(Number(text)) ? null : Number(text);
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    label,
    hint,
    error: ownError,
    size = "md",
    density,
    value: controlledValue,
    defaultValue = null,
    min,
    max,
    step = 1,
    onValueChange,
    onValueCommit,
    leading,
    unit,
    scrub = false,
    calculate = false,
    maximumFractionDigits,
    mixed = false,
    mixedLabel = "Different values",
    showStepButtons = true,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    containerClassName,
    className,
    id,
    required,
    disabled,
    readOnly,
    name,
    placeholder,
    onChange,
    onBlur,
    onKeyDown,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const error = useFormError(name, ownError);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = controlledValue === undefined ? ownValue : controlledValue;
  // Without a controlled value, the number that the person gives ends the mixed state.
  const [resolved, setResolved] = useState(false);
  if (resolved && !mixed) setResolved(false);
  const isMixed = mixed && !resolved;
  const shown = isMixed ? null : value;
  // Text that is being edited. It may be out of range until it is committed.
  const [draft, setDraft] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [initialValue] = useState(value);
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  const rootRef = useRef<HTMLDivElement>(null);
  const writing = useRef({ active: false, blocked: false });
  const generatedId = useId();
  const inputId = id ?? `cf-number-field-${generatedId}`;
  const labelId = label ? `${inputId}-label` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const limits = {
    min,
    max,
    step,
    base: calculate ? undefined : initialValue,
    free: calculate || undefined,
    maximumFractionDigits,
  };
  const format = (number: number | null) =>
    number === null
      ? ""
      : String(
          maximumFractionDigits === undefined ? number : settleNumber(number, { maximumFractionDigits }),
        );
  const text = draft ?? format(shown);
  const current = draft === null || calculate ? shown : parse(draft);
  const locked = Boolean(disabled || readOnly);

  const commits = useValueCommit(inputRef, onValueCommit, () => {
    if (!writing.current.active) settle();
  });
  // `from` differs from the rendered number if the same event has already written one.
  const report = (next: number | null, from = shown) => {
    if (next === from) return;
    commits.change(isMixed && from === null ? undefined : from, next);
    if (controlledValue === undefined) {
      setOwnValue(next);
      setResolved(true);
    }
    onValueChange?.(next);
  };
  /** Writes through the native setter, so React and form listeners see the same events as for typing. */
  const write = (next: number | null, { from = shown, finished = true } = {}) => {
    const input = inputRef.current;
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, format(next));
    writing.current = { active: true, blocked: false };
    input.dispatchEvent(new Event("input", { bubbles: true }));
    setDraft(null);
    if (!writing.current.blocked) report(next, from);
    if (finished) input.dispatchEvent(new Event("change", { bubbles: true }));
    writing.current.active = false;
  };
  /** Finishes the typed text and returns the number. Text that is not a number returns to the last number. */
  const settle = (): number | null => {
    const input = inputRef.current;
    if (!input) return shown;
    let result = shown;
    if (input.validity.badInput) {
      // Text such as "1e" has no value and React cannot see it, so clear it before the last number returns.
      input.value = "";
    } else if (draft !== null) {
      const parsed = calculate ? calculateNumber(input.value) : parse(input.value);
      if (parsed !== null || !calculate || input.value.trim() === "") {
        result = parsed === null ? null : settleNumber(parsed, limits);
        if (calculate ? result !== shown : result !== parsed) write(result);
      }
    }
    setDraft(null);
    return result;
  };
  const move = (steps: number): number | null => {
    if (!inputRef.current || locked) return null;
    const from = calculate ? settle() : parse(inputRef.current.value);
    const next = moveNumber(from ?? (isMixed ? value : null), steps, limits);
    if (next === from) return null;
    write(next, { from: calculate ? from : shown });
    return next;
  };
  const stepBy = (direction: 1 | -1) => {
    const next = move(direction);
    if (next !== null) setAnnouncement(format(next));
  };

  useFormReset(inputRef, () => {
    setResolved(false);
    if (mixed && controlledValue === undefined) {
      if (inputRef.current) inputRef.current.value = "";
      setOwnValue(initialValue);
      setDraft(null);
    } else write(initialValue);
    commits.commit();
  });

  const settledRef = useRef<{ value: number | null } | null>(null);
  const scrubbing = {
    start() {
      settledRef.current = { value: settle() };
      commits.commit();
      return { value: settledRef.current.value ?? (isMixed ? value : null), restore: !isMixed };
    },
    limits: () => limits,
    write(next: number | null) {
      const from = settledRef.current ? settledRef.current.value : shown;
      settledRef.current = null;
      write(next, { from, finished: false });
    },
    end(changed: boolean) {
      if (changed) inputRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
      else commits.commit();
    },
  };
  const scrubbingRef = useRef(scrubbing);
  useEffect(() => {
    scrubbingRef.current = scrubbing;
  });
  useEffect(() => {
    if (!scrub || !rootRef.current) return;
    const controller = createNumberScrubController(rootRef.current, {
      start: () => scrubbingRef.current.start(),
      limits: () => scrubbingRef.current.limits(),
      write: (next) => scrubbingRef.current.write(next),
      end: (changed) => scrubbingRef.current.end(changed),
    });
    return () => controller.destroy();
  }, [scrub]);

  const stepButton = (direction: 1 | -1) => {
    const increment = direction > 0;
    const buttonId = `${inputId}-${increment ? "increment" : "decrement"}`;
    const atLimit =
      current !== null &&
      (increment
        ? max !== undefined && moveNumber(current, 1, limits) <= current
        : min !== undefined && current <= min);
    return (
      <button
        type="button"
        className="cf-number-field__step"
        id={buttonId}
        // Arrow keys in the input do the same, so the buttons stay out of the tab order.
        tabIndex={-1}
        aria-label={increment ? incrementLabel : decrementLabel}
        aria-labelledby={labelId ? `${buttonId} ${labelId}` : undefined}
        aria-controls={inputId}
        aria-disabled={locked || atLimit || undefined}
        data-cf-number-increment={increment || undefined}
        data-cf-number-decrement={!increment || undefined}
        onClick={() => stepBy(direction)}
      />
    );
  };

  return (
    <div
      ref={rootRef}
      className={cx("cf-field", "cf-number-field", containerClassName)}
      data-density={density}
      data-size={size}
      data-scrub={scrub || undefined}
      data-mixed={isMixed || undefined}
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
      <div className="cf-number-field__control">
        {showStepButtons ? stepButton(-1) : null}
        {leading ? (
          <span className="cf-number-field__leading" aria-hidden="true">
            {leading}
          </span>
        ) : null}
        <input
          {...(calculate
            ? {
                // The keyboard for decimals has no signs for a calculation.
                inputMode: "text",
                autoComplete: "off",
                spellCheck: false,
                role: "spinbutton",
                "aria-valuemin": min,
                "aria-valuemax": max,
                "aria-valuenow": shown === null ? undefined : Number(format(shown)),
              }
            : { inputMode: "decimal" })}
          aria-valuetext={
            isMixed && draft === null
              ? mixedLabel
              : unit && current !== null
                ? numberValueText(format(current), unit)
                : undefined
          }
          aria-invalid={Boolean(error) || undefined}
          {...props}
          ref={setInput}
          id={inputId}
          className={cx("cf-number-field__input", className)}
          type={calculate ? "text" : "number"}
          name={name}
          {...(calculate ? {} : { min, max, step })}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={isMixed ? "—" : placeholder}
          value={text}
          aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            onChange?.(event);
            if (writing.current.active) writing.current.blocked = event.defaultPrevented;
            if (event.defaultPrevented || writing.current.active) return;
            const input = event.currentTarget;
            setDraft(input.value);
            if (calculate || input.validity.badInput) return;
            const parsed = parse(input.value);
            if (parsed === null || settleNumber(parsed, limits) === parsed) report(parsed);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            settle();
            commits.commit();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              const result = settle();
              if (calculate && draft !== null && draft !== format(result)) setAnnouncement(format(result));
              commits.commit();
            } else if (event.key === "Escape" && calculate && draft !== null) {
              // The same key must not also close a dialog around the field.
              event.preventDefault();
              setDraft(null);
            } else {
              const steps = numberKeySteps(event);
              if (steps === 0 || !(calculate || (scrub && Math.abs(steps) !== 1))) return;
              event.preventDefault();
              move(steps);
            }
          }}
        />
        {unit ? (
          <span className="cf-number-field__unit" aria-hidden="true">
            {unit}
          </span>
        ) : null}
        {showStepButtons ? stepButton(1) : null}
      </div>
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : hint ? (
        <div className="cf-field__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
      <span className="cf-visually-hidden" aria-live="polite" data-cf-number-status>
        {announcement}
      </span>
    </div>
  );
});
