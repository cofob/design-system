<script lang="ts">
  import { Button, Stack, Tree, type TreeItem } from "@cofob/design-system-svelte";

  let items = $state.raw<TreeItem[]>([
    {
      id: "part-1",
      label: "Part one",
      children: [
        { id: "arrival", label: "Arrival" },
        { id: "harbor", label: "The harbor" },
      ],
    },
    { id: "notes", label: "Notes" },
  ]);
  let value = $state<readonly string[]>(["arrival"]);
  let renaming = $state<string | null>(null);

  const rename = (list: readonly TreeItem[], id: string, label: string): TreeItem[] =>
    list.map((item) =>
      item.id === id ? { ...item, label } : { ...item, children: rename(item.children ?? [], id, label) },
    );
</script>

<Stack gap="sm" align="start">
  <Button variant="secondary" size="sm" onclick={() => (renaming = value[0] ?? null)}>Rename</Button>
  <Tree
    label="Chapters"
    {items}
    {value}
    onValueChange={(next) => (value = next)}
    {renaming}
    onRenamingChange={(id) => (renaming = id)}
    renameLabel="New title"
    onRename={(id, label) => (items = rename(items, id, label))}
  />
</Stack>
