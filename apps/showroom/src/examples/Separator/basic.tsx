import { Separator, Stack, Text } from "@cofob/design-system-react";

export function SeparatorExample() {
  return (
    <Stack>
      <Text>Account settings</Text>
      <Separator />
      <Text>Notification settings</Text>
    </Stack>
  );
}
