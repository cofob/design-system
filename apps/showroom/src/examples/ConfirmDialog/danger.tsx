import { ConfirmDialog } from "@cofob/design-system-react";

export function ConfirmDialogDangerExample() {
  return (
    <ConfirmDialog
      trigger="Delete project"
      title="Delete this project?"
      description="You cannot undo this action."
      tone="danger"
      confirmLabel="Delete project"
      cancelLabel="Keep project"
    />
  );
}
