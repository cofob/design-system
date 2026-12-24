import { DateField } from "@cofob/design-system-react";

export function DateFieldErrorExample() {
  return (
    <DateField
      label="Date of birth"
      name="birthday"
      defaultValue="2030-01-01"
      autoComplete="bday"
      error="Enter a date in the past."
    />
  );
}
