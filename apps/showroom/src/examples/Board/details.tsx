import { useState } from "react";
import { moveBoardItems } from "@cofob/design-system-css";
import { Board, Text } from "@cofob/design-system-react";

const initialColumns = [
  {
    id: "review",
    label: "Review",
    items: [
      { id: "42", label: "Dark theme", href: "#issue-42", person: "Mira", date: "Due on Monday" },
      { id: "57", label: "Faster search", href: "#issue-57", person: "Noor", date: "Due on Friday" },
    ],
  },
  {
    id: "released",
    label: "Released",
    items: [{ id: "38", label: "Offline mode", href: "#issue-38", person: "Tariq", date: "Since May" }],
  },
];

export function BoardDetailsExample() {
  const [columns, setColumns] = useState(initialColumns);

  return (
    <Board headingLevel={3} columns={columns} onMove={(move) => setColumns(moveBoardItems(columns, move))}>
      {(issue) => (
        <Text size="sm" tone="muted">
          {issue.person}, {issue.date}
        </Text>
      )}
    </Board>
  );
}
