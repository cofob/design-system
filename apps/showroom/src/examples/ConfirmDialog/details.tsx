import { ConfirmDialog, Text } from "@cofob/design-system-react";

export function ConfirmDialogDetailsExample() {
  return (
    <ConfirmDialog trigger="Remove Mira" title="Remove Mira?" tone="danger" confirmLabel="Remove">
      <Text>Mira loses access to 3 projects.</Text>
    </ConfirmDialog>
  );
}
