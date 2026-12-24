import { useState } from "react";
import { Button, Stack, Table, TableSortHeader } from "@cofob/design-system-react";
import type { TableSort } from "@cofob/design-system-react";

const queue = [
  { name: "Import", minutes: 4 },
  { name: "Backup", minutes: 12 },
  { name: "Report", minutes: 1 },
];

export function TableSortControlledExample() {
  const [sort, setSort] = useState<TableSort | null>(null);
  const order = sort?.direction === "descending" ? -1 : 1;
  const rows = sort ? queue.toSorted((a, b) => order * (a.minutes - b.minutes)) : queue;

  return (
    <Stack gap="sm" align="start">
      <Table label="Queue" minWidth="20rem" sort={sort} onSortChange={setSort}>
        <thead>
          <tr>
            <th scope="col">Task</th>
            <TableSortHeader column="minutes" data-numeric>
              Minutes
            </TableSortHeader>
          </tr>
        </thead>
        <tbody>
          {rows.map((task) => (
            <tr key={task.name}>
              <th scope="row">{task.name}</th>
              <td data-numeric>{task.minutes}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Button size="sm" variant="secondary" onClick={() => setSort(null)}>
        Queue order
      </Button>
    </Stack>
  );
}
