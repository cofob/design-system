import { Button, Table, VisuallyHidden } from "@cofob/design-system-react";

export function VisuallyHiddenTableExample() {
  return (
    <Table label="Sessions">
      <thead>
        <tr>
          <th scope="col">Device</th>
          <th scope="col">
            <VisuallyHidden>Actions</VisuallyHidden>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Laptop</th>
          <td>
            <Button size="sm" variant="secondary">
              Sign out
            </Button>
          </td>
        </tr>
      </tbody>
    </Table>
  );
}
