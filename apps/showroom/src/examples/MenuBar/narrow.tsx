import { DropdownMenu, MenuBar, Stack } from "@cofob/design-system-react";

const menus = [
  { id: "file", label: "File", submenu: [{ id: "new", label: "New" }] },
  { id: "edit", label: "Edit", submenu: [{ id: "undo", label: "Undo" }] },
  { id: "view", label: "View", submenu: [{ id: "zoom-in", label: "Zoom in" }] },
  { id: "window", label: "Window", submenu: [{ id: "minimize", label: "Minimize" }] },
  { id: "help", label: "Help", submenu: [{ id: "about", label: "About" }] },
];

export function MenuBarNarrowExample() {
  return (
    <Stack gap="md" align="start" style={{ inlineSize: "12rem" }}>
      <MenuBar label="Application" items={menus} />
      <DropdownMenu trigger="Menu" items={menus} />
    </Stack>
  );
}
