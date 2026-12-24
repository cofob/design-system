import { Field } from "@cofob/design-system-react";

export function FieldErrorExample() {
  return (
    <Field label="Guests" htmlFor="guests" error="Enter a number from 1 to 8." errorId="guests-error">
      <input
        className="cf-input"
        id="guests"
        name="guests"
        type="number"
        min={1}
        max={8}
        defaultValue={12}
        aria-invalid
        aria-describedby="guests-error"
      />
    </Field>
  );
}
