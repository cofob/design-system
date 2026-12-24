import { useState } from "react";
import { CommandPalette, Stack } from "@cofob/design-system-react";

const groups = [
  {
    id: "display",
    label: "Display",
    commands: [
      {
        id: "theme",
        label: "Theme",
        groups: [
          {
            id: "themes",
            label: "Themes",
            commands: [
              { id: "light", label: "Light" },
              { id: "dark", label: "Dark" },
            ],
          },
        ],
      },
      { id: "compact", label: "Compact view" },
    ],
  },
];

export function CommandPalettePagesExample() {
  const [preference, setPreference] = useState("None");

  return (
    <Stack gap="sm">
      <CommandPalette
        trigger="Preferences"
        backLabel="All commands"
        groups={groups}
        onSelect={(command) => setPreference(command.id)}
      />
      <output>{preference}</output>
    </Stack>
  );
}
