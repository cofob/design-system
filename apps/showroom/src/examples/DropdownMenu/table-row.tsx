import { DropdownMenu, IconButton, Table } from "@cofob/design-system-react";
import { Ellipsis } from "lucide-react";

const files = ["report.pdf", "budget.csv"];
const actions = [
  { id: "download", label: "Download" },
  { id: "rename", label: "Rename" },
];

export function DropdownMenuTableRowExample() {
  return (
    <Table label="Files" minWidth="20rem">
      <thead>
        <tr>
          <th scope="col">File</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr key={file}>
            <td>{file}</td>
            <td>
              <DropdownMenu
                trigger={<IconButton label={`Actions for ${file}`} icon={Ellipsis} />}
                items={actions}
                placement="left"
              />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
