"use client";

import { forwardRef, useEffect, useReducer } from "react";
import type { InputHTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";

export interface MixedInputProps extends InputHTMLAttributes<HTMLInputElement> {
  indeterminate: boolean;
}

/** The mixed state is a DOM property without an attribute, so only a mounted component can set it. */
export const MixedInput = forwardRef<HTMLInputElement, MixedInputProps>(function MixedInput(
  { indeterminate, onChange, ...props },
  forwardedRef,
) {
  const [inputRef, setInput] = useMergedRef(forwardedRef);
  // A click clears the native state. Rendering again restores it while the prop stays set.
  const [, sync] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  });
  return (
    <input
      {...props}
      ref={setInput}
      type="checkbox"
      onChange={(event) => {
        onChange?.(event);
        sync();
      }}
    />
  );
});
