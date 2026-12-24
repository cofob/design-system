import { CommandPalette } from "@cofob/design-system-react";

const groups = [
  {
    id: "people",
    label: "People",
    commands: [
      { id: "mira", label: "Mira" },
      { id: "sam", label: "Sam" },
    ],
  },
];

export function CommandPaletteLabelsExample() {
  return (
    <CommandPalette
      trigger="Assign"
      label="Assign to"
      placeholder="Search people"
      emptyLabel="No people found"
      closeLabel="Close people search"
      groups={groups}
    />
  );
}
