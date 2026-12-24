import { useState } from "react";
import { findTreeMove, moveTreeItems, type TreeDirection } from "@cofob/design-system-css";
import { Button, DropdownMenu, Stack, Tree, type TreeItem, type TreeMove } from "@cofob/design-system-react";

const initialItems: TreeItem[] = [
  {
    id: "album",
    label: "Album",
    children: [
      { id: "intro", label: "Intro" },
      { id: "song", label: "Song" },
    ],
  },
  { id: "bonus", label: "Bonus" },
];

export function TreeMoveMenuExample() {
  const [items, setItems] = useState(initialItems);
  const [value, setValue] = useState<readonly string[]>(["song"]);
  const handleMove = (move: TreeMove | null) => move && setItems(moveTreeItems(items, move));

  return (
    <Stack gap="sm" align="start">
      <DropdownMenu
        trigger={
          <Button variant="secondary" size="sm">
            Move
          </Button>
        }
        items={[
          { id: "up", label: "Move up" },
          { id: "down", label: "Move down" },
          { id: "in", label: "Move into the item above" },
          { id: "out", label: "Move out" },
        ]}
        onSelect={({ id }) => handleMove(findTreeMove(items, value, id as TreeDirection))}
      />
      <Tree
        label="Tracks"
        items={items}
        defaultExpanded={["album"]}
        value={value}
        onValueChange={setValue}
        onMove={handleMove}
      />
    </Stack>
  );
}
