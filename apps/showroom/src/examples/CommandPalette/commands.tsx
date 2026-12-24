import { CommandPalette } from "@cofob/design-system-react";

const groups = [
  {
    id: "navigation",
    label: "Navigation",
    commands: [
      { id: "foundations", label: "Foundations", keywords: ["color", "theme"], href: "/foundations/" },
    ],
  },
  {
    id: "note",
    label: "Note",
    commands: [
      { id: "new", label: "New note", description: "Start an empty note", shortcut: "N" },
      { id: "archive", label: "Archive", description: "Select a note first", disabled: true },
    ],
  },
];

export function CommandPaletteCommandsExample() {
  return <CommandPalette trigger="Open commands" groups={groups} />;
}
