import { MenuBar, Stack } from "@cofob/design-system-react";

const menus = [
  { id: "file", label: "File", submenu: [{ id: "new", label: "New" }] },
  { id: "edit", label: "Edit", submenu: [{ id: "undo", label: "Undo" }] },
];

export function MenuBarSizesExample() {
  return (
    <Stack gap="sm" align="start">
      <MenuBar label="Small" items={menus} size="sm" />
      <MenuBar label="Medium" items={menus} size="md" />
      <MenuBar label="Large" items={menus} size="lg" />
    </Stack>
  );
}
