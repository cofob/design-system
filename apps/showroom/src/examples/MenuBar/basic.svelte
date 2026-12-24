<script lang="ts">
  import { MenuBar } from "@cofob/design-system-svelte";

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
</script>

<MenuBar label="Editor" items={menus} onSelect={(item) => console.log("Selected", item.id)} />
