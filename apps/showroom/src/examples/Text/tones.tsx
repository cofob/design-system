import { Stack, Text } from "@cofob/design-system-react";

export function TextTonesExample() {
  return (
    <Stack gap="sm">
      <Text>Default</Text>
      <Text tone="muted">Muted</Text>
      <Text tone="subtle">Subtle</Text>
    </Stack>
  );
}
