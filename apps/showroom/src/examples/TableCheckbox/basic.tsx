import { Table, TableCheckbox, TableSelection } from "@cofob/design-system-react";

export function TableCheckboxExample() {
  return (
    <TableSelection rows={["Ada", "Grace"]}>
      <Table label="Members" minWidth="20rem">
        <thead>
          <tr>
            <th scope="col">
              <TableCheckbox label="Select all members" />
            </th>
            <th scope="col">Name</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <TableCheckbox value="Ada" label="Select Ada" />
            </td>
            <th scope="row">Ada</th>
          </tr>
          <tr>
            <td>
              <TableCheckbox value="Grace" label="Select Grace" />
            </td>
            <th scope="row">Grace</th>
          </tr>
          <tr>
            <td>
              <TableCheckbox value="Linus" label="Select Linus" disabled />
            </td>
            <th scope="row">Linus</th>
          </tr>
        </tbody>
      </Table>
    </TableSelection>
  );
}
