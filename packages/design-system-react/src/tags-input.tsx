"use client";

import { forwardRef, useEffect, useId, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { addPastedTags, addTags, addTypedTags, tagsInputLabels } from "@cofob/design-system-css";
import type { TagEntry, TagsInputLabels } from "@cofob/design-system-css";
import { ChipsControl } from "./chips.js";
import { useControllableState, useFormReset, useMergedRef } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface TagsInputProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue" | "max">,
    DensityProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  max?: number;
  /** Returns an error text for a value that is not valid. */
  validate?: (value: string) => string | undefined;
  labels?: Partial<TagsInputLabels>;
  containerClassName?: string;
}

export const TagsInput = forwardRef<HTMLInputElement, TagsInputProps>(function TagsInput(
  {
    label,
    hint,
    error,
    value: controlledValue,
    defaultValue = [],
    onValueChange,
    max,
    validate,
    labels,
    containerClassName,
    density,
    className,
    id,
    name,
    required,
    disabled = false,
    readOnly = false,
    onChange,
    onCompositionEnd,
    onPaste,
    onKeyDown,
    onBlur,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const [values, setValues] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
  });
  const [initialValues] = useState(values);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  const generatedId = useId();
  const inputId = id ?? `cf-tags-input-${generatedId}`;
  const labelId = label ? `${inputId}-label` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const fieldError = useFormError(name, error);
  const shownError = problem || fieldError;
  const errorId = shownError ? `${inputId}-error` : undefined;
  const texts = { ...tagsInputLabels, ...labels };
  const addOptions = { max, validate, labels: texts };

  useEffect(() => inputRef.current?.setCustomValidity(problem), [inputRef, problem]);

  const change = (next: readonly string[]) => {
    if (next.length === values.length && next.every((entry, index) => entry === values[index])) return;
    setValues(next);
    onValueChange?.([...next]);
  };
  const remove = (entry: string) => {
    setAnnouncement(texts.removed(entry));
    setProblem("");
    change(values.filter((candidate) => candidate !== entry));
  };
  const accept = ({ text: rest, result }: TagEntry) => {
    setText(rest);
    setProblem(result.error);
    setAnnouncement(result.announcement);
    change(result.values);
  };
  const commit = () => {
    const result = addTags(values, text, addOptions);
    accept({ text: result.rest, result });
  };
  const type = (next: string, composing: boolean) => {
    const entry = composing ? null : addTypedTags(values, next, addOptions);
    if (entry) accept(entry);
    else {
      setText(next);
      setProblem("");
    }
  };

  useFormReset(inputRef, () => {
    setText("");
    setProblem("");
    setAnnouncement("");
    change(initialValues);
  });

  return (
    <div
      className={cx("cf-field", "cf-tags-input", containerClassName)}
      data-density={density}
      data-invalid={Boolean(shownError) || undefined}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        // Another window has the focus now, and the user can come back to the text.
        if (inputRef.current?.matches(":focus")) return;
        if (text.trim()) commit();
      }}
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
      <ChipsControl
        className="cf-chips"
        items={values.map((entry) => ({ value: entry, label: entry }))}
        labelId={labelId}
        removeLabel={texts.remove}
        disabled={disabled || readOnly}
        onRemove={remove}
        focusInput={() => inputRef.current?.focus()}
      >
        <input
          autoComplete="off"
          aria-invalid={Boolean(shownError) || undefined}
          {...props}
          ref={setInput}
          id={inputId}
          className={cx("cf-chips__input", className)}
          type="text"
          // The input holds only new text, so the chips satisfy `required`.
          required={required && values.length === 0}
          aria-required={required || undefined}
          disabled={disabled}
          readOnly={readOnly}
          value={text}
          data-cf-field-name={name}
          aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            onChange?.(event);
            if (event.defaultPrevented) return;
            type(event.currentTarget.value, (event.nativeEvent as InputEvent).isComposing);
          }}
          onCompositionEnd={(event) => {
            onCompositionEnd?.(event);
            type(event.currentTarget.value, false);
          }}
          onPaste={(event) => {
            onPaste?.(event);
            if (event.defaultPrevented || readOnly) return;
            const pasted = event.clipboardData.getData("text");
            const entry = addPastedTags(values, event.currentTarget, pasted, addOptions);
            if (!entry) return;
            event.preventDefault();
            accept(entry);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || readOnly) return;
            // Enter belongs to the IME while it composes text.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === "Enter" && text.trim()) {
              event.preventDefault();
              commit();
            } else if (event.key === "Backspace" && text === "" && !event.repeat) {
              const last = values.at(-1);
              if (last !== undefined) remove(last);
            }
          }}
          onBlur={onBlur}
        />
      </ChipsControl>
      {name
        ? values.map((entry) => (
            <input type="hidden" name={name} value={entry} disabled={disabled} key={entry} />
          ))
        : null}
      {shownError ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {shownError}
        </div>
      ) : hint ? (
        <div className="cf-field__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
      <span className="cf-visually-hidden" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
});
