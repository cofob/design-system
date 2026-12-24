import { Table } from "@cofob/design-system-react";

const ports = [
  ["SSH", 22],
  ["DNS", 53],
  ["HTTP", 80],
  ["HTTPS", 443],
  ["PostgreSQL", 5432],
  ["Redis", 6379],
  ["Prometheus", 9090],
] as const;

export function TableHeightExample() {
  return (
    <Table label="Ports" maxHeight="14rem" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col" data-numeric>
            Port
          </th>
        </tr>
      </thead>
      <tbody>
        {ports.map(([service, port]) => (
          <tr key={port}>
            <th scope="row">{service}</th>
            <td data-numeric>{port}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
