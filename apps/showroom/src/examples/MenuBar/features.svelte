<script lang="ts">
  import { MenuBar } from "@cofob/design-system-svelte";

  let grid = $state(true);
</script>

<MenuBar
  label="Drawing"
  items={[
    {
      id: "file",
      label: "File",
      submenu: [
        { id: "save", label: "Save", shortcut: "mod+s" },
        {
          id: "export",
          label: "Export",
          submenu: [
            { id: "png", label: "PNG" },
            { id: "svg", label: "SVG" },
          ],
        },
      ],
    },
    {
      id: "view",
      label: "View",
      submenu: [{ id: "grid", label: "Grid", type: "checkbox", checked: grid }],
    },
    { id: "help", label: "Help", href: "#help" },
  ]}
  onSelect={(item) => {
    if (item.id === "grid") grid = !grid;
  }}
/>
