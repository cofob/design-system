import { useState } from "react";
import { Button, ButtonGroup } from "@cofob/design-system-react";

export function ButtonGroupSelectionExample() {
  const [view, setView] = useState("list");

  return (
    <ButtonGroup label="View" attached>
      <Button
        variant={view === "list" ? "primary" : "secondary"}
        aria-pressed={view === "list"}
        onClick={() => setView("list")}
      >
        List
      </Button>
      <Button
        variant={view === "board" ? "primary" : "secondary"}
        aria-pressed={view === "board"}
        onClick={() => setView("board")}
      >
        Board
      </Button>
    </ButtonGroup>
  );
}
