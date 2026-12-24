<script lang="ts">
  import { File, Folder } from "@lucide/svelte";
  import { moveTreeItems } from "@cofob/design-system-css";
  import { Tree, type TreeItem } from "@cofob/design-system-svelte";

  const folders = ["design", "texts"];
  let items = $state.raw<TreeItem[]>([
    {
      id: "design",
      label: "Design",
      icon: folder,
      children: [
        { id: "sketch", label: "sketch.png", icon: file },
        { id: "colors", label: "colors.json", icon: file },
      ],
    },
    {
      id: "texts",
      label: "Texts",
      icon: folder,
      children: [{ id: "readme", label: "readme.md", icon: file }],
    },
  ]);
</script>

{#snippet folder()}<Folder />{/snippet}
{#snippet file()}<File />{/snippet}

<Tree
  label="Project"
  multiple
  {items}
  defaultExpanded={folders}
  onMove={(move) => (items = moveTreeItems(items, move))}
  canMove={({ target, place }) => place !== "inside" || folders.includes(target)}
/>
