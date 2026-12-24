import type { MenuGroup, MenuItem } from "@cofob/design-system-react";
import { commandSets, findCommand, shortcutOf, type Command } from "./commands";
import type { EditorState } from "./store/store";

const toItem = (state: EditorState) => (command: Command) => ({
  id: command.id,
  label: command.label,
  disabled: !(command.enabled?.(state) ?? true),
  destructive: command.id === "delete",
  ...shortcutOf(command),
  ...(command.type && { type: command.type, checked: command.checked!(state) }),
});

export const barMenus = (state: EditorState): MenuItem[] =>
  commandSets.map(({ id, label, groups }) => ({
    id,
    label,
    submenu: groups.map((commands, index) => ({ id: `${id}-${index}`, items: commands.map(toItem(state)) })),
  }));

const objectMenu = [
  ["frame-selection", "duplicate", "copy", "paste"],
  ["group", "ungroup", "move-up", "move-down"],
  ["hide", "lock", "unlock", "insert-key"],
  ["delete"],
];
const emptyMenu = [
  ["add-box", "add-sphere", "add-cylinder", "add-point"],
  ["paste", "select-all", "show-all"],
  ["frame-all"],
];

/** Menu for the selected objects, or for the empty part of the scene. */
export const contextGroups = (state: EditorState): MenuGroup[] =>
  (state.selection.length > 0 ? objectMenu : emptyMenu).map((ids, index) => ({
    id: String(index),
    items: ids.map((id) => {
      const command = findCommand(id);
      const item = toItem(state)(command);
      return id.startsWith("add-") ? { ...item, label: `Add ${item.label.toLowerCase()}` } : item;
    }),
  }));
