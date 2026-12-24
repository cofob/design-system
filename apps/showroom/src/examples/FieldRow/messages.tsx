import { DateField, FieldRow, Stack } from "@cofob/design-system-react";

export function FieldRowMessagesExample() {
  return (
    <Stack>
      <FieldRow label="Trip" hint="First and last day.">
        <DateField aria-label="First day" defaultValue="2026-08-01" />
        <DateField aria-label="Last day" defaultValue="2026-08-09" />
      </FieldRow>
      <FieldRow label="Stay" error="The last day is before the first day.">
        <DateField aria-label="Arrival" defaultValue="2026-08-04" aria-invalid />
        <DateField aria-label="Departure" defaultValue="2026-08-02" aria-invalid />
      </FieldRow>
    </Stack>
  );
}
