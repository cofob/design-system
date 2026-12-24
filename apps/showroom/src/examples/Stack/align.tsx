import { Card, Grid, Stack } from "@cofob/design-system-react";

export function StackAlignExample() {
  return (
    <Grid columns={4} minColumnWidth="8rem">
      <Stack align="start" gap="sm">
        <Card padding="sm">Start</Card>
        <Card padding="sm">Short</Card>
      </Stack>
      <Stack align="center" gap="sm">
        <Card padding="sm">Center</Card>
        <Card padding="sm">Short</Card>
      </Stack>
      <Stack align="end" gap="sm">
        <Card padding="sm">End</Card>
        <Card padding="sm">Short</Card>
      </Stack>
      <Stack align="stretch" gap="sm">
        <Card padding="sm">Stretch</Card>
        <Card padding="sm">Short</Card>
      </Stack>
    </Grid>
  );
}
