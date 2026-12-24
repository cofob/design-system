import { useState } from "react";
import { Button, Stack, Tree, type TreeItem } from "@cofob/design-system-react";

const initialItems: TreeItem[] = [
  {
    id: "part-1",
    label: "Part one",
    children: [
      { id: "arrival", label: "Arrival" },
      { id: "harbor", label: "The harbor" },
    ],
  },
  { id: "notes", label: "Notes" },
];

const rename = (items: readonly TreeItem[], id: string, label: string): TreeItem[] =>
  items.map((item) =>
    item.id === id ? { ...item, label } : { ...item, children: rename(item.children ?? [], id, label) },
  );

export function TreeRenameExample() {
  const [items, setItems] = useState(initialItems);
  const [value, setValue] = useState<readonly string[]>(["arrival"]);
  const [renaming, setRenaming] = useState<string | null>(null);

  return (
    <Stack gap="sm" align="start">
      <Button variant="secondary" size="sm" onClick={() => setRenaming(value[0] ?? null)}>
        Rename
      </Button>
      <Tree
        label="Chapters"
        items={items}
        value={value}
        onValueChange={setValue}
        renaming={renaming}
        onRenamingChange={setRenaming}
        renameLabel="New title"
        onRename={(id, label) => setItems(rename(items, id, label))}
      />
    </Stack>
  );
}
