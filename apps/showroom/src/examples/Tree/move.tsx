import { File, Folder } from "lucide-react";
import { useState } from "react";
import { moveTreeItems } from "@cofob/design-system-css";
import { Tree, type TreeItem } from "@cofob/design-system-react";

const folders = ["design", "texts"];
const initialItems: TreeItem[] = [
  {
    id: "design",
    label: "Design",
    icon: <Folder />,
    children: [
      { id: "sketch", label: "sketch.png", icon: <File /> },
      { id: "colors", label: "colors.json", icon: <File /> },
    ],
  },
  {
    id: "texts",
    label: "Texts",
    icon: <Folder />,
    children: [{ id: "readme", label: "readme.md", icon: <File /> }],
  },
];

export function TreeMoveExample() {
  const [items, setItems] = useState(initialItems);

  return (
    <Tree
      label="Project"
      multiple
      items={items}
      defaultExpanded={folders}
      onMove={(move) => setItems(moveTreeItems(items, move))}
      canMove={({ target, place }) => place !== "inside" || folders.includes(target)}
    />
  );
}
