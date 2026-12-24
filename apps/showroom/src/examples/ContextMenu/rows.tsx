import { useState } from "react";
import { ContextMenu, Link, Stack, Table, Text } from "@cofob/design-system-react";

const files = [
  { name: "report.pdf", locked: false },
  { name: "budget.csv", locked: true },
];

export function ContextMenuRowsExample() {
  const [file, setFile] = useState(files[0]!);
  const [status, setStatus] = useState("Nothing selected");

  return (
    <Stack gap="sm">
      <Text>{status}</Text>
      <ContextMenu
        label={`Actions for ${file.name}`}
        items={[
          { id: "download", label: `Download ${file.name}` },
          { id: "delete", label: "Delete", destructive: true, disabled: file.locked },
        ]}
        onSelect={(item) => setStatus(`${item.id}: ${file.name}`)}
      >
        <Table label="Files">
          <tbody>
            {files.map((entry) => (
              <tr key={entry.name} onContextMenu={() => setFile(entry)}>
                <td>
                  <Link href={`#${entry.name}`}>{entry.name}</Link>
                </td>
                <td>{entry.locked ? "Locked" : ""}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </ContextMenu>
    </Stack>
  );
}
