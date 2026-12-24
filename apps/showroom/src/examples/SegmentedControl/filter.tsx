import { useState } from "react";
import { SegmentedControl, Stack } from "@cofob/design-system-react";

const filters = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];
const tasks = [
  { title: "Update the menu", status: "open" },
  { title: "Order chairs", status: "done" },
];

export function SegmentedControlFilterExample() {
  const [filter, setFilter] = useState("all");

  return (
    <Stack>
      <SegmentedControl
        label="Task status"
        labelHidden
        options={filters}
        value={filter}
        onValueChange={setFilter}
      />
      <ul>
        {tasks
          .filter((task) => filter === "all" || task.status === filter)
          .map((task) => (
            <li key={task.title}>{task.title}</li>
          ))}
      </ul>
    </Stack>
  );
}
