import { PasswordInput, Stack } from "@cofob/design-system-react";

export function PasswordInputSizesExample() {
  return (
    <Stack>
      <PasswordInput size="sm" label="Small" name="small" />
      <PasswordInput size="md" label="Medium" name="medium" />
      <PasswordInput size="lg" label="Large" name="large" />
    </Stack>
  );
}
