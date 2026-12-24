import { TimeField } from "@cofob/design-system-react";

export function TimeFieldRangeExample() {
  return (
    <TimeField
      label="Appointment"
      name="appointment"
      min="09:00"
      max="17:00"
      step={900}
      defaultValue="09:30"
      hint="From 9:00 to 17:00, every 15 minutes."
    />
  );
}
