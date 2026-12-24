import { useState } from "react";
import { Button, Stack, Table, TableSkeleton } from "@cofob/design-system-react";

export function TableSkeletonLoadExample() {
  const [loading, setLoading] = useState(true);

  return (
    <Stack gap="sm" align="start">
      <Table label="Invoices" minWidth="20rem">
        <thead>
          <tr>
            <th scope="col">Invoice</th>
            <th scope="col" data-numeric>
              Total
            </th>
          </tr>
        </thead>
        {loading ? (
          <TableSkeleton columns={2} rows={2} label="Loading invoices" />
        ) : (
          <tbody>
            <tr>
              <th scope="row">June</th>
              <td data-numeric>€16</td>
            </tr>
            <tr>
              <th scope="row">July</th>
              <td data-numeric>€18</td>
            </tr>
          </tbody>
        )}
      </Table>
      <Button size="sm" variant="secondary" onClick={() => setLoading(!loading)}>
        {loading ? "Show data" : "Show loading"}
      </Button>
    </Stack>
  );
}
