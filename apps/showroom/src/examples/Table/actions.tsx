import { Badge, IconButton, Table } from "@cofob/design-system-react";
import { Trash2 } from "lucide-react";

export function TableActionsExample() {
  return (
    <Table label="Deployments" verticalAlign="middle">
      <thead>
        <tr>
          <th scope="col">Branch</th>
          <th scope="col">Status</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">main</th>
          <td>
            <Badge tone="success">Live</Badge>
          </td>
          <td>
            <IconButton size="sm" variant="ghost" label="Delete main" icon={Trash2} />
          </td>
        </tr>
        <tr>
          <th scope="row">search</th>
          <td>
            <Badge tone="danger">Failed</Badge>
          </td>
          <td>
            <IconButton size="sm" variant="ghost" label="Delete search" icon={Trash2} />
          </td>
        </tr>
      </tbody>
    </Table>
  );
}
