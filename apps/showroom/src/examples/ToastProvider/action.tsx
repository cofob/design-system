import { useState } from "react";
import { Button, Stack, Text, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function ArchiveButton() {
  const { toast } = useToast();
  const [archived, setArchived] = useState(false);

  function archive() {
    setArchived(true);
    toast({ title: "Note archived", action: { label: "Undo", onClick: () => setArchived(false) } });
  }

  return (
    <Stack gap="sm" align="center">
      <Text>{archived ? "Archived" : "Active"}</Text>
      <Button onClick={archive}>Archive note</Button>
    </Stack>
  );
}

export function ToastProviderActionExample() {
  return (
    <ToastProvider>
      <ArchiveButton />
      <ToastViewport />
    </ToastProvider>
  );
}
