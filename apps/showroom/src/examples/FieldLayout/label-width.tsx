import { DateField, FieldLayout, TimeField } from "@cofob/design-system-react";

export function FieldLayoutLabelWidthExample() {
  return (
    <FieldLayout labelWidth="5em">
      <DateField label="Date" defaultValue="2026-08-01" />
      <TimeField label="Time" defaultValue="09:30" />
    </FieldLayout>
  );
}
