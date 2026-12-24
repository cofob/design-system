import { useState } from "react";
import { Table, TableSortHeader } from "@cofob/design-system-react";
import type { TableSort } from "@cofob/design-system-react";

const files = [
  { name: "notes.md", size: 12 },
  { name: "photo.jpg", size: 840 },
  { name: "report.pdf", size: 310 },
];

function sortFiles({ column, direction }: TableSort) {
  const order = direction === "ascending" ? 1 : -1;
  return files.toSorted(
    (a, b) => order * (column === "size" ? a.size - b.size : a.name.localeCompare(b.name)),
  );
}

export function TableSortHeaderExample() {
  const [rows, setRows] = useState(files);

  return (
    <Table
      label="Files"
      minWidth="20rem"
      defaultSort={{ column: "name", direction: "ascending" }}
      onSortChange={(sort) => setRows(sortFiles(sort))}
    >
      <thead>
        <tr>
          <TableSortHeader column="name">Name</TableSortHeader>
          <TableSortHeader column="size" data-numeric>
            Size
          </TableSortHeader>
        </tr>
      </thead>
      <tbody>
        {rows.map((file) => (
          <tr key={file.name}>
            <th scope="row">{file.name}</th>
            <td data-numeric>{file.size} KB</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
