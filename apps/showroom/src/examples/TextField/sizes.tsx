import { Stack, TextField } from "@cofob/design-system-react";

export function TextFieldSizesExample() {
  return (
    <Stack>
      <TextField size="sm" label="Small" name="small" />
      <TextField size="md" label="Medium" name="medium" />
      <TextField size="lg" label="Large" name="large" />
    </Stack>
  );
}
