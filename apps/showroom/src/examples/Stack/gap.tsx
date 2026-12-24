import { Card, Inline, Stack } from "@cofob/design-system-react";

export function StackGapExample() {
  return (
    <Inline align="start" gap="lg">
      <Stack gap="none">
        <Card padding="sm">None</Card>
        <Card padding="sm">None</Card>
      </Stack>
      <Stack gap="xs">
        <Card padding="sm">Extra small</Card>
        <Card padding="sm">Extra small</Card>
      </Stack>
      <Stack gap="sm">
        <Card padding="sm">Small</Card>
        <Card padding="sm">Small</Card>
      </Stack>
      <Stack gap="md">
        <Card padding="sm">Medium</Card>
        <Card padding="sm">Medium</Card>
      </Stack>
      <Stack gap="lg">
        <Card padding="sm">Large</Card>
        <Card padding="sm">Large</Card>
      </Stack>
      <Stack gap="xl">
        <Card padding="sm">Extra large</Card>
        <Card padding="sm">Extra large</Card>
      </Stack>
    </Inline>
  );
}
