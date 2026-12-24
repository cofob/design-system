import { useState } from "react";
import { Button, Stack, Text, useConfirm } from "@cofob/design-system-react";

export function ConfirmDialogFromCodeExample() {
  const confirm = useConfirm();
  const [status, setStatus] = useState("Draft saved");

  async function discard() {
    const ok = await confirm({
      title: "Discard the draft?",
      tone: "danger",
      confirmLabel: "Discard",
    });
    if (ok) setStatus("Draft discarded");
  }

  return (
    <Stack gap="sm" align="center">
      <Text>{status}</Text>
      <Button variant="secondary" onClick={discard}>
        Discard draft
      </Button>
    </Stack>
  );
}
