<script lang="ts">
  import { File, Folder } from "@lucide/svelte";
  import { Tree } from "@cofob/design-system-svelte";
</script>

{#snippet folder()}<Folder />{/snippet}
{#snippet file()}<File />{/snippet}

<Tree
  label="Backup"
  defaultExpanded={["documents"]}
  items={[
    {
      id: "documents",
      label: "Documents",
      icon: folder,
      children: [
        { id: "contract", label: "contract.pdf", icon: file },
        { id: "old", label: "old contract.pdf", icon: file, muted: true },
        { id: "locked", label: "taxes.pdf", icon: file, disabled: true },
      ],
    },
    {
      id: "photos",
      label: "Photos",
      icon: folder,
      children: [{ id: "lake", label: "lake.jpg", icon: file }],
    },
  ]}
/>
