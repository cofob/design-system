import { useState } from "react";
import { Table, TableSortHeader } from "@cofob/design-system-react";

const releases = [
  { version: "1.10", date: "2026-11-02", label: "2 November 2026" },
  { version: "1.9", date: "2026-06-20", label: "20 June 2026" },
  { version: "1.2", date: "2025-12-09", label: "9 December 2025" },
];

export function TableSortHeaderDatesExample() {
  const [rows, setRows] = useState(releases);

  return (
    <Table
      label="Releases"
      minWidth="20rem"
      defaultSort={{ column: "date", direction: "descending" }}
      onSortChange={() => setRows(rows.toReversed())}
    >
      <thead>
        <tr>
          <th scope="col">Version</th>
          <TableSortHeader column="date">Date</TableSortHeader>
        </tr>
      </thead>
      <tbody>
        {rows.map((release) => (
          <tr key={release.version}>
            <th scope="row">{release.version}</th>
            <td>
              <time dateTime={release.date}>{release.label}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
