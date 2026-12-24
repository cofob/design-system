"use client";

import { forwardRef } from "react";
import { clearSearchField, handleSearchFieldKey } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { TextField } from "./form-fields.js";
import type { TextFieldProps } from "./static.js";
import { cx } from "./utils.js";
import { valueChange } from "./value-change.js";

export interface SearchFieldProps extends Omit<
  TextFieldProps,
  "type" | "value" | "defaultValue" | "leading" | "trailing" | "showCount" | "countLabel"
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Receives the text when the user presses Enter. A form around the field is still submitted. */
  onSearch?: (value: string) => void;
  /** Accessible name of the clear button. */
  clearLabel?: string;
}

/** Search input with a clear button. Escape clears it too. */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    size = "md",
    clearLabel = "Clear search",
    placeholder,
    className,
    onChange,
    onKeyDown,
    onValueChange,
    onSearch,
    ...props
  },
  forwardedRef,
) {
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  return (
    <TextField
      enterKeyHint="search"
      {...props}
      ref={setInput}
      type="search"
      size={size}
      // CSS hides the clear button of an empty field with :placeholder-shown, which needs a placeholder.
      placeholder={placeholder || " "}
      className={cx("cf-search-field", className)}
      onChange={valueChange(onChange, onValueChange)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) handleSearchFieldKey(event.nativeEvent, onSearch);
      }}
      leading={<span className="cf-search-field__icon" aria-hidden="true" />}
      trailing={
        <button
          type="button"
          className="cf-input__action"
          aria-label={clearLabel}
          onClick={() => {
            const input = inputRef.current;
            if (!input) return;
            clearSearchField(input);
            input.focus();
          }}
        />
      }
    />
  );
});
