import { Checkbox, Stack } from "@cofob/design-system-react";

export function CheckboxErrorExample() {
  return (
    <Stack gap="xs">
      <Checkbox name="privacy" label="I accept the privacy policy" error="Accept the policy to continue." />
    </Stack>
  );
}
