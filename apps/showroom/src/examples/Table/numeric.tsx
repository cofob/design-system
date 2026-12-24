import { Table } from "@cofob/design-system-react";

export function TableNumericExample() {
  return (
    <Table label="Costs" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col" data-numeric>
            Price
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Storage</th>
          <td data-numeric>€1,112.40</td>
        </tr>
        <tr>
          <th scope="row">Traffic</th>
          <td data-numeric>€94.05</td>
        </tr>
      </tbody>
    </Table>
  );
}
