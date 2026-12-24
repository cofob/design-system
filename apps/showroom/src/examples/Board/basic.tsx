import { useState } from "react";
import { moveBoardItems } from "@cofob/design-system-css";
import { Board, type BoardColumn } from "@cofob/design-system-react";

const initialColumns: BoardColumn[] = [
  {
    id: "open",
    label: "Open",
    items: [
      { id: "tent", label: "Buy a tent" },
      { id: "map", label: "Print the map" },
    ],
  },
  { id: "active", label: "In progress", items: [{ id: "train", label: "Book the train" }] },
  { id: "done", label: "Done", items: [] },
];

export function BoardExample() {
  const [columns, setColumns] = useState(initialColumns);

  return (
    <Board columns={columns} empty="No tasks" onMove={(move) => setColumns(moveBoardItems(columns, move))}>
      {(task) => task.label}
    </Board>
  );
}
