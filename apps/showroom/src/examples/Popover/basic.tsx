import { Link, Popover, Stack, Text } from "@cofob/design-system-react";

export function PopoverExample() {
  return (
    <Popover trigger="Storage details">
      <Stack gap="sm">
        <Text>4.2 GB of 10 GB used.</Text>
        <Link href="/settings/storage/">Manage storage</Link>
      </Stack>
    </Popover>
  );
}
