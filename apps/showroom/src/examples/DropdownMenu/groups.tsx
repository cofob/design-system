import { DropdownMenu } from "@cofob/design-system-react";
import { Copy, Download, Pencil } from "lucide-react";

const actions = [
  {
    id: "edit-group",
    label: "Edit",
    items: [
      { id: "rename", label: "Rename", icon: <Pencil />, shortcut: "F2" },
      { id: "copy", label: "Copy", icon: <Copy />, shortcut: "mod+c" },
    ],
  },
  {
    id: "export-group",
    label: "Export",
    items: [{ id: "download", label: "Download", icon: <Download /> }],
  },
  { id: "delete", label: "Delete", destructive: true },
];

export function DropdownMenuGroupsExample() {
  return <DropdownMenu trigger="File" items={actions} />;
}
