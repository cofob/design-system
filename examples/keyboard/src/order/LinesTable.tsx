import { Table } from "@cofob/design-system-react";
import type { ReactNode } from "react";
import { formatPrice } from "../config/price";
import type { BasketLine } from "./useBasket";

interface LinesTableProps {
  lines: readonly BasketLine[];
  shipping?: { label: string; amount: number };
  /** Replaces the plain quantity, for example with a field. */
  renderQuantity?: (line: BasketLine) => ReactNode;
}

export function LinesTable({ lines, shipping, renderQuantity }: LinesTableProps) {
  const total = lines.reduce((sum, { amount }) => sum + amount, shipping?.amount ?? 0);
  return (
    <Table verticalAlign="middle" label="Items of the order" minWidth="0" striped={false}>
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Quantity</th>
          <th scope="col" data-numeric>
            Price
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.id}>
            <th scope="row">{line.label}</th>
            <td>{renderQuantity ? renderQuantity(line) : line.quantity}</td>
            <td data-numeric>{formatPrice(line.amount)}</td>
          </tr>
        ))}
        {shipping && (
          <tr>
            <th scope="row" colSpan={2}>
              {shipping.label}
            </th>
            <td data-numeric>{formatPrice(shipping.amount)}</td>
          </tr>
        )}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={2}>
            Total with 25% VAT
          </th>
          <td data-numeric>
            <strong>{formatPrice(total)}</strong>
          </td>
        </tr>
      </tfoot>
    </Table>
  );
}
