import { useState } from "react";
import { Button, ContextMenu } from "@cofob/design-system-react";

export function ContextMenuGroupsExample() {
  const [pinned, setPinned] = useState(true);

  return (
    <ContextMenu
      label="Note actions"
      items={[
        {
          id: "edit",
          items: [
            { id: "copy", label: "Copy", shortcut: "mod+c" },
            { id: "pinned", label: "Pinned", type: "checkbox", checked: pinned },
            {
              id: "move",
              label: "Move to",
              submenu: [
                { id: "work", label: "Work" },
                { id: "home", label: "Home" },
              ],
            },
          ],
        },
        { id: "remove", items: [{ id: "delete", label: "Delete", destructive: true, shortcut: "Delete" }] },
      ]}
      onSelect={(item) => {
        if (item.id === "pinned") setPinned(!pinned);
      }}
    >
      <Button variant="secondary">Shopping list</Button>
    </ContextMenu>
  );
}
