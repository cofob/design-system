import { Table } from "@cofob/design-system-react";

export function TableWidthExample() {
  return (
    <Table label="Browser support" minWidth="80rem" containerClassName="browser-support">
      <thead>
        <tr>
          <th scope="col">Feature</th>
          <th scope="col">Chrome</th>
          <th scope="col">Edge</th>
          <th scope="col">Firefox</th>
          <th scope="col">Safari</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Popover</th>
          <td>114</td>
          <td>114</td>
          <td>125</td>
          <td>17</td>
        </tr>
      </tbody>
    </Table>
  );
}
