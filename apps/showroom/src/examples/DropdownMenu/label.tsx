import { DropdownMenu } from "@cofob/design-system-react";

const people = [
  { id: "mira", label: "Mira" },
  { id: "jonas", label: "Jonas" },
];

export function DropdownMenuLabelExample() {
  return <DropdownMenu trigger={2} triggerLabel="Show 2 people" items={people} />;
}
