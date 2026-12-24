import { TimeField, Stack } from "@cofob/design-system-react";

export function TimeFieldSizesExample() {
  return (
    <Stack>
      <TimeField size="sm" label="Small" name="small" />
      <TimeField size="md" label="Medium" name="medium" />
      <TimeField size="lg" label="Large" name="large" />
    </Stack>
  );
}
