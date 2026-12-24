import { useState } from "react";
import { Alert, Button } from "@cofob/design-system-react";

export function AlertBannerExample() {
  const [open, setOpen] = useState(true);

  if (!open) return <Button onClick={() => setOpen(true)}>Show banner</Button>;
  return (
    <Alert variant="banner" tone="warning" dismissLabel="Dismiss banner" onDismiss={() => setOpen(false)}>
      The editor is read-only on Sunday from 02:00 to 04:00.
    </Alert>
  );
}
