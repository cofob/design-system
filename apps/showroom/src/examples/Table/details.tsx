import { Button, Table, Text } from "@cofob/design-system-react";

const services = [
  { name: "search", details: "Finds pages by their text" },
  { name: "mail", details: "Sends the invoices" },
];

export function TableDetailsExample() {
  return (
    <Table label="Services" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {services.map(({ name, details }) => (
          <tr key={name}>
            <th scope="row">
              {name}
              <Text size="sm" tone="muted">
                {details}
              </Text>
            </th>
            <td data-controls>
              <Button size="sm" variant="secondary" aria-label={`Restart ${name}`}>
                Restart
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
