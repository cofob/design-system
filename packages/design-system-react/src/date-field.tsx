import { forwardRef } from "react";
import { TextField } from "./static.js";
import type { TextFieldProps } from "./static.js";
import { valueChange } from "./value-change.js";

export interface DateFieldProps extends Omit<
  TextFieldProps,
  "type" | "value" | "defaultValue" | "leading" | "trailing" | "showCount" | "countLabel"
> {
  /** ISO date such as `2026-08-01`. An empty string is an empty field. */
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  onValueChange?: (value: string) => void;
}

/** ISO time such as `09:30`, with seconds if `step` is not a multiple of 60. */
export type TimeFieldProps = DateFieldProps;

/** Native date input. The browser shows the date in the format of the user. */
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  { size = "md", onChange, onValueChange, ...props },
  ref,
) {
  return (
    <TextField {...props} ref={ref} size={size} type="date" onChange={valueChange(onChange, onValueChange)} />
  );
});

/** Native time input. The browser shows the time in the format of the user. */
export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField(
  { size = "md", onChange, onValueChange, ...props },
  ref,
) {
  return (
    <TextField {...props} ref={ref} size={size} type="time" onChange={valueChange(onChange, onValueChange)} />
  );
});
