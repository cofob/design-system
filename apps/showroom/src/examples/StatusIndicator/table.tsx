import { StatusIndicator, Table } from "@cofob/design-system-react";

const services = [
  { name: "Website", tone: "success", status: "Operational" },
  { name: "API", tone: "warning", status: "Slow responses" },
  { name: "Email", tone: "danger", status: "Down" },
] as const;

export function StatusIndicatorTableExample() {
  return (
    <Table label="Services" minWidth="0">
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {services.map((service) => (
          <tr key={service.name}>
            <th scope="row">{service.name}</th>
            <td>
              <StatusIndicator tone={service.tone}>{service.status}</StatusIndicator>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
