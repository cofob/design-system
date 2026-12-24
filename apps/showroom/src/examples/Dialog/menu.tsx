import { useState } from "react";
import { Dialog, DropdownMenu, Text } from "@cofob/design-system-react";

const actions = [
  { id: "copy", label: "Copy link" },
  { id: "details", label: "Show details" },
];

export function DialogMenuExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DropdownMenu
        trigger="File actions"
        items={actions}
        onSelect={(item) => setOpen(item.id === "details")}
      />
      <Dialog open={open} onOpenChange={setOpen} title="File details">
        <Text>report.pdf, 1.2 MB</Text>
      </Dialog>
    </>
  );
}
