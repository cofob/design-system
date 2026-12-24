import { NumberField, Table } from "@cofob/design-system-react";

export function NumberFieldTableRowExample() {
  return (
    <Table label="Cart" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">Product</th>
          <th scope="col">Quantity</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Notebook</th>
          <td>
            <NumberField
              aria-label="Notebook quantity"
              decrementLabel="Remove one notebook"
              incrementLabel="Add one notebook"
              containerClassName="cart-quantity"
              size="sm"
              min={0}
              defaultValue={1}
            />
          </td>
        </tr>
      </tbody>
    </Table>
  );
}
