import { useState } from "react";
import { Alert, Button } from "@cofob/design-system-react";

export function AlertDismissibleExample() {
  const [open, setOpen] = useState(true);

  if (!open) return <Button onClick={() => setOpen(true)}>Show alert</Button>;
  return (
    <Alert
      tone="success"
      title="Changes saved"
      dismissLabel="Dismiss saved message"
      onDismiss={() => setOpen(false)}
    >
      The new version is live.
    </Alert>
  );
}
