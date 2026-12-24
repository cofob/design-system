import { DropdownMenu } from "@cofob/design-system-react";

const actions = [
  { id: "edit", label: "Edit" },
  { id: "duplicate", label: "Duplicate" },
];

export function DropdownMenuExample() {
  return (
    <DropdownMenu
      trigger="Note actions"
      items={actions}
      onSelect={(item) => console.log("Selected", item.id)}
    />
  );
}
