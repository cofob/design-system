import { Table } from "@cofob/design-system-react";

export function TableHeaderExample() {
  return (
    <Table label="Regions" headerTone="muted">
      <thead>
        <tr>
          <th scope="col">Region</th>
          <th scope="col">Latency</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Europe</th>
          <td>24 ms</td>
        </tr>
        <tr>
          <th scope="row">Asia</th>
          <td>81 ms</td>
        </tr>
      </tbody>
    </Table>
  );
}
