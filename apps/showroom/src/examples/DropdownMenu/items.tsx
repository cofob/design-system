import { DropdownMenu } from "@cofob/design-system-react";

const actions = [
  { id: "history", label: "View history", href: "/projects/42/history/" },
  { id: "restore", label: "Restore", disabled: true },
  { id: "delete", label: "Delete", destructive: true },
];

export function DropdownMenuItemsExample() {
  return <DropdownMenu trigger="Project actions" items={actions} />;
}
