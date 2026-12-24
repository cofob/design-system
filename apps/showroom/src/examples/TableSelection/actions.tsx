import { useState } from "react";
import { Button, Inline, Table, TableCheckbox, TableSelection, Text } from "@cofob/design-system-react";

export function TableSelectionActionsExample() {
  const [branches, setBranches] = useState(["search", "table", "upload"]);
  const [selected, setSelected] = useState<string[]>([]);

  function remove() {
    setBranches(branches.filter((branch) => !selected.includes(branch)));
    setSelected([]);
  }

  return (
    <TableSelection
      rows={branches}
      value={selected}
      onValueChange={setSelected}
      selectedLabel="Branches selected"
    >
      <Inline gap="sm">
        <Button size="sm" variant="danger" disabled={selected.length === 0} onClick={remove}>
          Delete
        </Button>
        <Text>{selected.length} selected</Text>
      </Inline>
      <Table label="Branches" minWidth="20rem">
        <thead>
          <tr>
            <th scope="col">
              <TableCheckbox label="Select all branches" />
            </th>
            <th scope="col">Name</th>
          </tr>
        </thead>
        <tbody>
          {branches.map((branch) => (
            <tr key={branch}>
              <td>
                <TableCheckbox value={branch} label={`Select ${branch}`} />
              </td>
              <th scope="row">{branch}</th>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableSelection>
  );
}
