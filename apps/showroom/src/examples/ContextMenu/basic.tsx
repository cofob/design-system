import { Button, ContextMenu } from "@cofob/design-system-react";

const actions = [
  { id: "rename", label: "Rename" },
  { id: "delete", label: "Delete", destructive: true },
];

export function ContextMenuExample() {
  return (
    <ContextMenu label="File actions" items={actions} onSelect={(item) => console.log("Selected", item.id)}>
      <Button variant="secondary">report.pdf</Button>
    </ContextMenu>
  );
}
