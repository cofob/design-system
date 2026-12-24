import { Alert, Stack } from "@cofob/design-system-react";

export function AlertTonesExample() {
  return (
    <Stack gap="sm">
      <Alert tone="neutral">The archive has 12 notes.</Alert>
      <Alert tone="info">A new version is available.</Alert>
      <Alert tone="success">Changes saved.</Alert>
      <Alert tone="warning">The certificate expires in 7 days.</Alert>
      <Alert tone="danger">The upload failed.</Alert>
    </Stack>
  );
}
