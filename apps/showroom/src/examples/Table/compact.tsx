import { Table } from "@cofob/design-system-react";

export function TableCompactExample() {
  return (
    <Table label="Server limits" density="compact" striped={false}>
      <thead>
        <tr>
          <th scope="col">Limit</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Upload size</th>
          <td>5 MB</td>
        </tr>
        <tr>
          <th scope="row">Requests per minute</th>
          <td>60</td>
        </tr>
      </tbody>
    </Table>
  );
}
