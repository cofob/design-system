import { Table, TableEmpty } from "@cofob/design-system-react";

export function TableEmptyExample() {
  return (
    <Table label="Files" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col" data-numeric>
            Size
          </th>
        </tr>
      </thead>
      <TableEmpty columns={2}>No files</TableEmpty>
    </Table>
  );
}
