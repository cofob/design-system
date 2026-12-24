import { useState } from "react";
import { moveBoardItems } from "@cofob/design-system-css";
import { Board, type BoardColumn } from "@cofob/design-system-react";

const initialColumns: BoardColumn[] = [
  { id: "offen", label: "Offen", items: [{ id: "brot", label: "Brot kaufen" }] },
  { id: "fertig", label: "Fertig", items: [] },
];

export function BoardLabelsExample() {
  const [columns, setColumns] = useState(initialColumns);

  return (
    <Board
      columns={columns}
      empty="Keine Aufgaben"
      labels={{
        move: (label) => `${label} verschieben`,
        up: "Nach oben",
        down: "Nach unten",
        to: (column) => `Nach ${column}`,
        moved: (label, column, position, count) => `${label}: ${column}, ${position} von ${count}`,
      }}
      onMove={(move) => setColumns(moveBoardItems(columns, move))}
    >
      {(task) => task.label}
    </Board>
  );
}
