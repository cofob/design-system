import { Table } from "@cofob/design-system-react";

const services = [
  { name: "search", status: "Running" },
  { name: "mail", status: "Degraded" },
  { name: "images", status: "Running" },
];
const current = "mail";

export function TableCurrentExample() {
  return (
    <Table label="Services" minWidth="16rem">
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {services.map(({ name, status }) => (
          <tr key={name} aria-current={name === current || undefined}>
            <th scope="row">{name}</th>
            <td>{status}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
