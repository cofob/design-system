import { Card, Stack } from "@cofob/design-system-react";

export function StackExample() {
  return (
    <Stack>
      <Card padding="sm">Draft the note</Card>
      <Card padding="sm">Check the links</Card>
      <Card padding="sm">Publish</Card>
    </Stack>
  );
}
