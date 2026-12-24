import { useState } from "react";
import { Button, CommandPalette, Stack, Text } from "@cofob/design-system-react";

const groups = [
  {
    id: "view",
    label: "View",
    commands: [
      { id: "zoom-in", label: "Zoom in" },
      { id: "zoom-out", label: "Zoom out" },
    ],
  },
];

export function CommandPaletteControlledExample() {
  const [open, setOpen] = useState(false);

  return (
    <Stack gap="sm">
      <Button onClick={() => setOpen(true)}>Change view</Button>
      <Text>{open ? "Open" : "Closed"}</Text>
      <CommandPalette open={open} onOpenChange={setOpen} groups={groups} />
    </Stack>
  );
}
