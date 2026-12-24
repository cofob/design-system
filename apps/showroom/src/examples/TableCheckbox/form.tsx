import { useState } from "react";
import { Button, Stack, Table, TableCheckbox, TableSelection, Text } from "@cofob/design-system-react";

const backups = ["Monday", "Tuesday"];

export function TableCheckboxFormExample() {
  const [submitted, setSubmitted] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(new FormData(event.currentTarget).getAll("backup").join(", "));
      }}
    >
      <Stack gap="sm" align="start">
        <TableSelection rows={backups} defaultValue={["Monday"]}>
          <Table label="Backups" minWidth="16rem">
            <thead>
              <tr>
                <th scope="col">
                  <TableCheckbox label="Select all backups" />
                </th>
                <th scope="col">Name</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((backup) => (
                <tr key={backup}>
                  <td>
                    <TableCheckbox name="backup" value={backup} label={`Select ${backup}`} />
                  </td>
                  <th scope="row">{backup}</th>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableSelection>
        <Button type="submit">Download</Button>
        <Text role="status">{submitted}</Text>
      </Stack>
    </form>
  );
}
