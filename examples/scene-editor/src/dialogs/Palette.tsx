import { CommandPalette } from "@cofob/design-system-react";
import { commandSets, shortcutOf, runCommand } from "../commands";
import { getState, setState, useEditor } from "../store/store";

/** All commands with a text search. On a narrow screen, it replaces the menu bar. */
export function Palette() {
  const state = useEditor((current) => current);
  return (
    <CommandPalette
      label="Commands"
      placeholder="Find a command"
      emptyLabel="No commands found"
      open={state.dialog === "palette"}
      onOpenChange={(open) => setState({ dialog: open ? "palette" : null })}
      groups={commandSets.map(({ id, label, groups }) => ({
        id,
        label,
        commands: groups.flat().map((command) => ({
          id: command.id,
          label: command.label,
          disabled: !(command.enabled?.(state) ?? true),
          ...shortcutOf(command),
          onSelect: () => {
            if (command.id !== "palette") runCommand(command);
            else if (getState().dialog === "palette") setState({ dialog: null });
          },
        })),
      }))}
    />
  );
}
