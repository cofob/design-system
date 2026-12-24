import { CommandPalette, Inline, Kbd } from "@cofob/design-system-react";

const groups = [
  {
    id: "docs",
    label: "Docs",
    commands: [
      { id: "accessibility", label: "Accessibility", href: "/accessibility/" },
      { id: "migration", label: "Migration", href: "/migration/" },
    ],
  },
];

export function CommandPaletteShortcutExample() {
  return (
    <Inline gap="sm">
      <CommandPalette trigger="Search" shortcut="mod+k" groups={groups} />
      <Kbd keys={["Ctrl", "K"]} />
    </Inline>
  );
}
