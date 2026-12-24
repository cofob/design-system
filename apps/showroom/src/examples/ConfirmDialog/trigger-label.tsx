import { ConfirmDialog } from "@cofob/design-system-react";

export function ConfirmDialogTriggerLabelExample() {
  return (
    <ConfirmDialog trigger={3} triggerLabel="Clear 3 alerts" title="Clear 3 alerts?" confirmLabel="Clear" />
  );
}
