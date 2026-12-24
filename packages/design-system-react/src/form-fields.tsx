"use client";

import { forwardRef } from "react";
import type { ForwardRefExoticComponent, ReactNode, RefAttributes } from "react";
import { useFormError } from "./form-errors.js";
import * as dates from "./date-field.js";
import * as fields from "./static.js";

interface FieldErrorProps {
  name?: string | undefined;
  error?: ReactNode;
}

/** Connects a static field that has an `error` prop to the closest Form. */
function withFormError<Props extends FieldErrorProps, Element>(
  Field: ForwardRefExoticComponent<Props & RefAttributes<Element>>,
  displayName: string,
) {
  const Connected = forwardRef<Element, Props>(function ConnectedField(props, ref) {
    const error = useFormError(props.name, props.error);
    return <Field {...(props as unknown as Props & RefAttributes<Element>)} error={error} ref={ref} />;
  });
  Connected.displayName = displayName;
  return Connected as ForwardRefExoticComponent<Props & RefAttributes<Element>>;
}

export const TextField = withFormError(fields.TextField, "TextField");
export const Textarea = withFormError(fields.Textarea, "Textarea");
export const DateField = withFormError(dates.DateField, "DateField");
export const TimeField = withFormError(dates.TimeField, "TimeField");
export const Select = withFormError(fields.Select, "Select");
export const Fieldset = withFormError(fields.Fieldset, "Fieldset");
export const Checkbox = withFormError(fields.Checkbox, "Checkbox");
export const Switch = withFormError(fields.Switch, "Switch");
