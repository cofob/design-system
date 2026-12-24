import { Stack } from "@cofob/design-system-react";

export function StackListExample() {
  return (
    <Stack as="ul" gap="sm" role="list">
      <li>Read the contract</li>
      <li>Sign the contract</li>
      <li>Send the contract</li>
    </Stack>
  );
}
