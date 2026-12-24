import { MenuBar } from "@cofob/design-system-react";

const menus = [
  {
    id: "file",
    label: "File",
    submenu: [
      { id: "new", label: "New" },
      { id: "open", label: "Open" },
    ],
  },
  {
    id: "edit",
    label: "Edit",
    submenu: [
      { id: "undo", label: "Undo" },
      { id: "redo", label: "Redo" },
    ],
  },
];

export function MenuBarExample() {
  return <MenuBar label="Editor" items={menus} onSelect={(item) => console.log("Selected", item.id)} />;
}
