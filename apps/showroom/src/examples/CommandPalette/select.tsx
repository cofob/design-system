import { useState } from "react";
import { CommandPalette, Stack, Text } from "@cofob/design-system-react";

const groups = [
  {
    id: "status",
    label: "Set status",
    commands: [
      { id: "todo", label: "To do" },
      { id: "done", label: "Done" },
    ],
  },
];

export function CommandPaletteSelectExample() {
  const [status, setStatus] = useState("To do");

  return (
    <Stack gap="sm">
      <CommandPalette
        trigger="Change status"
        groups={groups}
        onSelect={(command) => setStatus(command.label)}
      />
      <Text>Status: {status}</Text>
    </Stack>
  );
}
