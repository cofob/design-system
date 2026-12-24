<script lang="ts">
  import { DropdownMenu } from "@cofob/design-system-svelte";
  import { Copy, Download, Pencil } from "@lucide/svelte";
</script>

{#snippet pencil()}<Pencil />{/snippet}
{#snippet copy()}<Copy />{/snippet}
{#snippet download()}<Download />{/snippet}

<DropdownMenu
  label="File"
  items={[
    {
      id: "edit-group",
      label: "Edit",
      items: [
        { id: "rename", label: "Rename", icon: pencil, shortcut: "F2" },
        { id: "copy", label: "Copy", icon: copy, shortcut: "mod+c" },
      ],
    },
    {
      id: "export-group",
      label: "Export",
      items: [{ id: "download", label: "Download", icon: download }],
    },
    { id: "delete", label: "Delete", destructive: true },
  ]}
/>
