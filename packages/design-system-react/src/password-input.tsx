"use client";

import { forwardRef, useEffect, useState } from "react";
import { hidePasswordOnSubmit, setPasswordVisible } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { TextField } from "./form-fields.js";
import type { TextFieldProps } from "./static.js";
import { cx } from "./utils.js";
import { valueChange } from "./value-change.js";

export interface PasswordInputProps extends Omit<
  TextFieldProps,
  "type" | "value" | "defaultValue" | "leading" | "trailing" | "showCount" | "countLabel"
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Accessible name of the button. Its pressed state says if the text is visible. */
  toggleLabel?: string;
}

/** Password input with a button that shows the text. The text is hidden again on submit. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  {
    autoComplete = "current-password",
    size = "md",
    toggleLabel = "Show password",
    className,
    disabled,
    onChange,
    onValueChange,
    ...props
  },
  forwardedRef,
) {
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (inputRef.current) return hidePasswordOnSubmit(inputRef.current, () => setVisible(false));
  }, [inputRef]);

  return (
    <TextField
      autoCapitalize="none"
      spellCheck={false}
      {...props}
      ref={setInput}
      type={visible ? "text" : "password"}
      size={size}
      autoComplete={autoComplete}
      className={cx("cf-password-input", className)}
      disabled={disabled}
      onChange={valueChange(onChange, onValueChange)}
      trailing={
        <button
          type="button"
          className="cf-input__action"
          aria-label={toggleLabel}
          aria-pressed={visible}
          disabled={disabled}
          // A pressed pointer would move the focus from the input to the button.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (inputRef.current) setPasswordVisible(inputRef.current, !visible);
            setVisible(!visible);
          }}
        />
      }
    />
  );
});
