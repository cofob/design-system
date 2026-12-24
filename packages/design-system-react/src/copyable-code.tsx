"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { HTMLAttributes } from "react";
import { createCopyAction } from "@cofob/design-system-css";
import type { CopyAction, CopyState } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";

/** How the visitor copies the code: a click on the code, a button, or a button that shows on hover. */
export type CodeCopyMode = "click" | "button" | "hover";

export interface CopyableCodeProps extends HTMLAttributes<HTMLElement> {
  mode: CodeCopyMode;
  copyValue?: string;
  copyLabel?: string;
  copiedLabel?: string;
  copyErrorLabel?: string;
  copyResetAfter?: number;
  onCopyStateChange?: (state: CopyState) => void;
}

export const CopyableCode = forwardRef<HTMLElement, CopyableCodeProps>(function CopyableCode(
  {
    mode,
    copyValue,
    copyLabel = "Copy",
    copiedLabel = "Copied",
    copyErrorLabel = "Try again",
    copyResetAfter = 1800,
    onCopyStateChange,
    className,
    id,
    ...props
  },
  forwardedRef,
) {
  const generatedId = useId();
  const codeId = id ?? `${generatedId}-code`;
  const labelId = `${generatedId}-label`;
  const [codeRef, setCode] = useMergedRef(forwardedRef);
  const [state, setState] = useState<CopyState>("idle");
  const actionRef = useRef<CopyAction | null>(null);
  const onStateChangeRef = useRef(onCopyStateChange);
  useEffect(() => {
    onStateChangeRef.current = onCopyStateChange;
  });
  useEffect(() => {
    const action = createCopyAction({
      copiedDuration: copyResetAfter,
      onStateChange(next) {
        setState(next);
        onStateChangeRef.current?.(next);
      },
    });
    actionRef.current = action;
    return () => {
      action.destroy();
      setState("idle");
    };
  }, [copyResetAfter]);

  const label = state === "copied" ? copiedLabel : state === "error" ? copyErrorLabel : copyLabel;
  const code = (
    <code {...props} ref={setCode} id={codeId} className={cx("cf-code", className)} data-cf-copy-source />
  );
  return (
    <span className="cf-code-copyable" data-copyable={mode} data-cf-copy-scope>
      {mode === "click" ? null : code}
      <button
        type="button"
        className="cf-code-copyable__button"
        aria-labelledby={`${labelId} ${codeId}`}
        data-copy-state={state}
        data-cf-copy-button
        data-cf-copy-managed="true"
        onClick={() => void actionRef.current?.copy(copyValue ?? codeRef.current?.textContent ?? "")}
      >
        {mode === "click" ? code : null}
        <span className="cf-copy-button__icon" aria-hidden="true" />
        <span className="cf-visually-hidden" id={labelId} data-cf-copy-label>
          {label}
        </span>
      </button>
      <span className="cf-visually-hidden" aria-live="polite" data-cf-copy-status>
        {state === "idle" ? "" : label}
      </span>
    </span>
  );
});
