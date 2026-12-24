import { Table, TableCheckbox, TableSelection } from "@cofob/design-system-react";

const files = ["notes.md", "photo.jpg", "report.pdf"];

export function TableSelectionExample() {
  return (
    <TableSelection rows={files} defaultValue={["photo.jpg"]}>
      <Table label="Files" minWidth="20rem">
        <thead>
          <tr>
            <th scope="col">
              <TableCheckbox label="Select all files" />
            </th>
            <th scope="col">Name</th>
          </tr>
        </thead>
        <tbody>
          {files.map((file) => (
            <tr key={file}>
              <td>
                <TableCheckbox value={file} label={`Select ${file}`} />
              </td>
              <th scope="row">{file}</th>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableSelection>
  );
}
