import { CommandPalette } from "@cofob/design-system-react";

const groups = [{ id: "start", label: "Start", commands: [{ id: "import", label: "Import notes" }] }];

export function CommandPaletteDefaultOpenExample() {
  return <CommandPalette defaultOpen groups={groups} />;
}
