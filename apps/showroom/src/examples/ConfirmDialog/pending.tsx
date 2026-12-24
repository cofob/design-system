import { ConfirmDialog } from "@cofob/design-system-react";

const restart = () => new Promise((resolve) => setTimeout(resolve, 1500));

export function ConfirmDialogPendingExample() {
  return (
    <ConfirmDialog
      trigger="Restart server"
      title="Restart the server?"
      confirmLabel="Restart"
      onConfirm={restart}
    />
  );
}
