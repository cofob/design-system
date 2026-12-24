import { ConfirmDialog } from "@cofob/design-system-react";

async function transfer() {
  throw new Error("The new owner has no account.");
}

export function ConfirmDialogErrorExample() {
  return (
    <ConfirmDialog
      trigger="Transfer project"
      title="Transfer this project?"
      confirmLabel="Transfer"
      onConfirm={transfer}
      formatError={(error) => (error instanceof Error ? error.message : "The transfer failed. Try again.")}
    />
  );
}
