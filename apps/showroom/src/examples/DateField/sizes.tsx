import { DateField, Stack } from "@cofob/design-system-react";

export function DateFieldSizesExample() {
  return (
    <Stack>
      <DateField size="sm" label="Small" name="small" />
      <DateField size="md" label="Medium" name="medium" />
      <DateField size="lg" label="Large" name="large" />
    </Stack>
  );
}
