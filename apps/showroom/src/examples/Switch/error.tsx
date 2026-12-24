import { Stack, Switch } from "@cofob/design-system-react";

export function SwitchErrorExample() {
  return (
    <Stack gap="xs">
      <Switch name="backup" label="Daily backup" error="The backup did not start. Connect a disk." />
    </Stack>
  );
}
