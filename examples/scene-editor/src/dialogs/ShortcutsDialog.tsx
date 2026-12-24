import { Dialog, Kbd, SearchField, Switch, Table, TableEmpty } from "@cofob/design-system-react";
import { useState } from "react";
import { commandSets } from "../commands";
import { setState, useEditor } from "../store/store";

const viewportKeys = [
  ["Turn the view", "Drag"],
  ["Move the view", "shift+Drag"],
  ["Zoom", "Wheel"],
  ["Select objects in a rectangle", "mod+Drag"],
  ["Add to the selection", "shift+Click"],
  ["Change snapping during a drag", "mod"],
  ["Move the selection, with all arrow keys", "ArrowLeft"],
  ["Move the selection up", "PageUp"],
  ["Move the selection down", "PageDown"],
] as const;

const rows = [
  ...commandSets.flatMap(({ label: group, groups }) =>
    groups.flat().flatMap(({ label, shortcut }) => (shortcut ? [{ group, label, shortcut }] : [])),
  ),
  ...viewportKeys.map(([label, shortcut]) => ({ group: "3D view", label, shortcut })),
];

export function ShortcutsDialog() {
  const open = useEditor((state) => state.dialog === "shortcuts");
  const singleKeys = useEditor((state) => state.singleKeys);
  const [query, setQuery] = useState("");
  const found = rows.filter(({ group, label }) =>
    `${group} ${label}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => setState({ dialog: next ? "shortcuts" : null })}
      title="Keyboard shortcuts"
      size="lg"
    >
      <div className="form-column">
        <Switch
          label="Shortcuts with one key"
          description="Turn this off if your voice control or keyboard starts commands by mistake."
          checked={singleKeys}
          onCheckedChange={(checked) => setState({ singleKeys: checked })}
        />
        <SearchField
          aria-label="Search shortcuts"
          placeholder="Search shortcuts"
          value={query}
          onValueChange={setQuery}
        />
        <Table label="Shortcuts" headerTone="muted" maxHeight="50dvh">
          <thead>
            <tr>
              <th scope="col">Command</th>
              <th scope="col">Menu</th>
              <th scope="col">Keys</th>
            </tr>
          </thead>
          {found.length === 0 ? (
            <TableEmpty columns={3}>No shortcuts found</TableEmpty>
          ) : (
            <tbody>
              {found.map(({ group, label, shortcut }) => (
                <tr key={`${group}-${label}`}>
                  <th scope="row">{label}</th>
                  <td>{group}</td>
                  <td>
                    <Kbd shortcut={shortcut} />
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </Table>
      </div>
    </Dialog>
  );
}
