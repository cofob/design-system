import { ColorField, Table } from "@cofob/design-system-react";

export function ColorFieldTableRowExample() {
  return (
    <Table label="Series" minWidth="18rem">
      <thead>
        <tr>
          <th scope="col">Series</th>
          <th scope="col">Color</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Visitors</th>
          <td>
            <ColorField
              aria-label="Visitors"
              pickerLabel="Choose a color"
              containerClassName="series-color"
              size="sm"
              defaultValue="#0284c7"
            />
          </td>
        </tr>
      </tbody>
    </Table>
  );
}
