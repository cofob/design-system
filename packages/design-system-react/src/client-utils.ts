"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, ForwardedRef, RefCallback, RefObject, SetStateAction } from "react";
import { createValueCommit, createValueCommitController } from "@cofob/design-system-css";
import type { ValueCommit } from "@cofob/design-system-css";

/** Gives a component its own ref to an element that also has a forwarded ref. */
export function useMergedRef<T>(forwardedRef: ForwardedRef<T>): [RefObject<T | null>, RefCallback<T>] {
  const ownRef = useRef<T | null>(null);
  const setRef = useCallback(
    (node: T | null) => {
      ownRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  return [ownRef, setRef];
}

/**
 * Runs after the browser has restored default values in the form that owns the referenced control.
 * `beforeReset` still sees the values from before the reset.
 */
export function useFormReset(
  controlRef: RefObject<HTMLInputElement | HTMLFieldSetElement | null>,
  onReset: () => void,
  beforeReset?: () => void,
): void {
  const callbackRef = useRef({ onReset, beforeReset });
  useEffect(() => {
    callbackRef.current = { onReset, beforeReset };
  });
  useEffect(() => {
    let active = true;
    const handleReset = (event: Event) => {
      if (!controlRef.current || event.target !== controlRef.current.form) return;
      callbackRef.current.beforeReset?.();
      setTimeout(() => {
        if (active && !event.defaultPrevented) callbackRef.current.onReset();
      });
    };
    document.addEventListener("reset", handleReset, true);
    return () => {
      active = false;
      document.removeEventListener("reset", handleReset, true);
    };
  }, [controlRef]);
}

/**
 * Reports a value once, when the person has finished the change. `beforeCommit` runs on the change event of the
 * input, before the report.
 */
export function useValueCommit<Value>(
  inputRef: RefObject<HTMLInputElement | null>,
  onValueCommit: ((value: Value) => void) | undefined,
  beforeCommit?: () => void,
): ValueCommit<Value> {
  const callbackRef = useRef({ onValueCommit, beforeCommit });
  useEffect(() => {
    callbackRef.current = { onValueCommit, beforeCommit };
  });
  const [commits] = useState(() =>
    createValueCommit<Value>((value) => callbackRef.current.onValueCommit?.(value)),
  );
  useEffect(() => {
    if (!inputRef.current) return;
    const controller = createValueCommitController(inputRef.current, () => {
      callbackRef.current.beforeCommit?.();
      commits.commit();
    });
    return () => controller.destroy();
  }, [commits, inputRef]);
  return commits;
}

/**
 * Restores the initial choice of a radio or checkbox group on form reset. The native inputs own an
 * uncontrolled group. A controlled group keeps its value until the parent accepts the reported one.
 */
export function useChoiceReset(
  forwardedRef: ForwardedRef<HTMLFieldSetElement>,
  {
    name,
    value,
    onReset,
  }: { name: string; value: readonly string[] | undefined; onReset: (value: string[]) => void },
): RefCallback<HTMLFieldSetElement> {
  const [fieldsetRef, setFieldset] = useMergedRef(forwardedRef);
  const [initialValue] = useState(value);
  const previousRef = useRef<readonly string[]>([]);
  const inputs = () =>
    Array.from(
      fieldsetRef.current?.querySelectorAll<HTMLInputElement>(
        "input[type='radio'], input[type='checkbox']",
      ) ?? [],
    ).filter((input) => input.name === name);
  const read = () => value ?? inputs().flatMap((input) => (input.checked ? [input.value] : []));
  useFormReset(
    fieldsetRef,
    () => {
      // The browser restored its own defaults, which React does not observe. Writing `checked` also marks the
      // inputs as changed: React rewrites `defaultChecked` later, and that selects an unmarked input again.
      for (const input of inputs()) input.checked = value ? value.includes(input.value) : input.checked;
      const next = value ? (initialValue ?? []) : read();
      const previous = value ?? previousRef.current;
      if (next.length !== previous.length || next.some((entry) => !previous.includes(entry)))
        onReset([...next]);
    },
    () => {
      if (!value) previousRef.current = read();
    },
  );
  return setFieldset;
}

/** Hovered or focused notifications must not expire under the user. */
export function isToastHeld(id: string): boolean {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-cf-toast-id]")).some(
    (node) =>
      node.dataset.cfToastId === id && (node.matches(":hover") || node.contains(document.activeElement)),
  );
}

export function useControllableState<T>(options: {
  value: T | undefined;
  defaultValue: T;
  onChange?: (value: T) => void;
}): [T, Dispatch<SetStateAction<T>>] {
  const { value, defaultValue, onChange } = options;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const controlled = value !== undefined;
  const currentValue = controlled ? value : internalValue;

  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const resolved = typeof next === "function" ? (next as (previous: T) => T)(currentValue) : next;
      if (!controlled) setInternalValue(resolved);
      if (!Object.is(currentValue, resolved)) onChange?.(resolved);
    },
    [controlled, currentValue, onChange],
  );

  return [currentValue, setValue];
}
