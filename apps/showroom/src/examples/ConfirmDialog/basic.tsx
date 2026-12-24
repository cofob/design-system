import { ConfirmDialog } from "@cofob/design-system-react";

export function ConfirmDialogExample() {
  return (
    <ConfirmDialog
      trigger="Publish"
      title="Publish this post?"
      confirmLabel="Publish"
      onConfirm={() => console.log("Published")}
    />
  );
}
