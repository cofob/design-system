import { Stack, StatusIndicator } from "@cofob/design-system-react";

export function StatusIndicatorTonesExample() {
  return (
    <Stack gap="sm">
      <StatusIndicator tone="neutral">Paused</StatusIndicator>
      <StatusIndicator tone="accent">Selected</StatusIndicator>
      <StatusIndicator tone="info">Maintenance</StatusIndicator>
      <StatusIndicator tone="success">Operational</StatusIndicator>
      <StatusIndicator tone="warning">Degraded</StatusIndicator>
      <StatusIndicator tone="danger">Down</StatusIndicator>
    </Stack>
  );
}
