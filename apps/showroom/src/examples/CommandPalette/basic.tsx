import { CommandPalette } from "@cofob/design-system-react";

const groups = [
  {
    id: "pages",
    label: "Pages",
    commands: [
      { id: "components", label: "Components", href: "/components/" },
      { id: "installation", label: "Installation", href: "/installation/" },
    ],
  },
];

export function CommandPaletteExample() {
  return <CommandPalette trigger="Go to page" groups={groups} />;
}
