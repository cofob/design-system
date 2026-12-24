<script lang="ts">
  import { DropdownMenu, MenuBar, Stack } from "@cofob/design-system-svelte";

  const menus = [
    { id: "file", label: "File", submenu: [{ id: "new", label: "New" }] },
    { id: "edit", label: "Edit", submenu: [{ id: "undo", label: "Undo" }] },
    { id: "view", label: "View", submenu: [{ id: "zoom-in", label: "Zoom in" }] },
    { id: "window", label: "Window", submenu: [{ id: "minimize", label: "Minimize" }] },
    { id: "help", label: "Help", submenu: [{ id: "about", label: "About" }] },
  ];
</script>

<Stack gap="md" align="start" style="inline-size: 12rem">
  <MenuBar label="Application" items={menus} />
  <DropdownMenu label="Menu" items={menus} />
</Stack>
