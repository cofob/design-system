<script lang="ts">
  import { Button, ContextMenu } from "@cofob/design-system-svelte";

  let pinned = $state(true);
</script>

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
    if (item.id === "pinned") pinned = !pinned;
  }}
>
  <Button variant="secondary">Shopping list</Button>
</ContextMenu>
