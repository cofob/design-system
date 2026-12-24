import { useState } from "react";
import { Button, ConfirmDialog, Stack, Text } from "@cofob/design-system-react";

export function ConfirmDialogControlledExample() {
  const [open, setOpen] = useState(false);
  const [archived, setArchived] = useState(false);

  return (
    <Stack gap="sm" align="center">
      <Text>{archived ? "Archived" : "Active"}</Text>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Archive
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Archive this note?"
        confirmLabel="Archive"
        onConfirm={() => setArchived(true)}
      />
    </Stack>
  );
}
