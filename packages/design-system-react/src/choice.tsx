import { forwardRef } from "react";
import type { ChangeEventHandler, InputHTMLAttributes, ReactNode } from "react";
import type { DensityProps, Size } from "./types.js";
import { cx } from "./utils.js";

export interface ChoiceProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "type">, DensityProps {
  label?: ReactNode;
  /** Label content. It replaces `label`. */
  children?: ReactNode;
  description?: ReactNode;
  size?: Size;
}

/** Calls the native handler, then reports the new state if the handler did not prevent the event. */
export function checkedChange(
  onChange: ChangeEventHandler<HTMLInputElement> | undefined,
  onCheckedChange: ((checked: boolean) => void) | undefined,
): ChangeEventHandler<HTMLInputElement> | undefined {
  if (!onCheckedChange) return onChange;
  return (event) => {
    onChange?.(event);
    if (!event.defaultPrevented) onCheckedChange(event.currentTarget.checked);
  };
}

export interface RadioProps extends ChoiceProps {
  onCheckedChange?: (checked: boolean) => void;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  {
    label,
    children,
    description,
    size = "md",
    density,
    className,
    disabled,
    onChange,
    onCheckedChange,
    ...props
  },
  ref,
) {
  return (
    <label
      className={cx("cf-radio", className)}
      data-density={density}
      data-size={size}
      data-disabled={disabled || undefined}
    >
      <input
        ref={ref}
        type="radio"
        disabled={disabled}
        onChange={checkedChange(onChange, onCheckedChange)}
        {...props}
      />
      <span className="cf-radio__control" aria-hidden="true" />
      <span className="cf-radio__content">
        <span className="cf-radio__label">{children ?? label}</span>
        {description ? <span className="cf-radio__description">{description}</span> : null}
      </span>
    </label>
  );
});
