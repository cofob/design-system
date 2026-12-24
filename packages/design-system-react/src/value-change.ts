import type { ChangeEventHandler } from "react";

/** Calls the native handler, then reports the new value if the handler did not prevent the event. */
export function valueChange(
  onChange: ChangeEventHandler<HTMLInputElement> | undefined,
  onValueChange: ((value: string) => void) | undefined,
): ChangeEventHandler<HTMLInputElement> | undefined {
  if (!onValueChange) return onChange;
  return (event) => {
    onChange?.(event);
    if (!event.defaultPrevented) onValueChange(event.currentTarget.value);
  };
}
