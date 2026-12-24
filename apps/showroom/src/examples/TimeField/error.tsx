import { TimeField } from "@cofob/design-system-react";

export function TimeFieldErrorExample() {
  return (
    <TimeField label="Closing time" name="closing" defaultValue="07:00" error="Enter a time after 8:00." />
  );
}
