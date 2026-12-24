import { forwardRef } from "react";
import type { HTMLAttributes } from "react";
import { splitHighlight } from "@cofob/design-system-css";
import type { CopyState } from "@cofob/design-system-css";
import { CopyableCode } from "./copyable-code.js";
import type { CodeCopyMode } from "./copyable-code.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export type { CodeCopyMode } from "./copyable-code.js";

export interface CodeProps extends HTMLAttributes<HTMLElement>, DensityProps {
  /** `true` is the same as `"button"`. */
  copyable?: boolean | CodeCopyMode;
  /** Text to copy. Default: the text of the code. */
  copyValue?: string;
  copyLabel?: string;
  copiedLabel?: string;
  copyErrorLabel?: string;
  copyResetAfter?: number;
  onCopyStateChange?: (state: CopyState) => void;
}

export const Code = forwardRef<HTMLElement, CodeProps>(function Code(
  {
    copyable = false,
    copyValue,
    copyLabel,
    copiedLabel,
    copyErrorLabel,
    copyResetAfter,
    onCopyStateChange,
    density,
    className,
    ...props
  },
  ref,
) {
  if (!copyable)
    return <code ref={ref} className={cx("cf-code", className)} data-density={density} {...props} />;
  return (
    <CopyableCode
      {...props}
      ref={ref}
      className={className}
      mode={copyable === true ? "button" : copyable}
      copyValue={copyValue}
      copyLabel={copyLabel}
      copiedLabel={copiedLabel}
      copyErrorLabel={copyErrorLabel}
      copyResetAfter={copyResetAfter}
      onCopyStateChange={onCopyStateChange}
    />
  );
});

export interface HighlightProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  text: string;
  query?: string;
  caseSensitive?: boolean;
}

export const Highlight = forwardRef<HTMLSpanElement, HighlightProps>(function Highlight(
  { text, query, caseSensitive = false, className, ...props },
  ref,
) {
  return (
    <span ref={ref} className={cx("cf-highlight", className)} {...props}>
      {splitHighlight(text, query, { caseSensitive }).map(({ value, match }, index) =>
        match ? <mark key={index}>{value}</mark> : value,
      )}
    </span>
  );
});
