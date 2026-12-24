import { Table, TableSkeleton } from "@cofob/design-system-react";

export function TableSkeletonExample() {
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
      <TableSkeleton columns={2} />
    </Table>
  );
}
