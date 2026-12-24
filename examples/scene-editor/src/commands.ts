import { kindLabels } from "./scene/tree";
import { lightKinds, meshKinds, type ObjectKind } from "./scene/types";
import {
  addObject,
  copySelection,
  duplicateSelection,
  groupSelection,
  insertKeys,
  nudge,
  paste,
  removeObjects,
  reorder,
  select,
  setLocked,
  setVisible,
  ungroupSelection,
} from "./store/actions";
import { getDensity, setDensity, type DensityName } from "./store/density";
import { resetLayout, togglePanels } from "./store/layout";
import { getState, redo, setState, undo, type EditorState } from "./store/store";
import { presetAngles, type CameraPreset } from "./viewport/camera";
import { frameObjects, orbit, zoom } from "./viewport/controller";

export interface Command {
  id: string;
  label: string;
  /** `mod` is Command on Apple computers and Control on others. */
  shortcut?: string;
  otherShortcut?: string;
  run: () => void;
  enabled?: (state: EditorState) => boolean;
  /** State of a command that turns something on. */
  checked?: (state: EditorState) => boolean;
  type?: "checkbox" | "radio";
}

/** The property for menus and tooltips. */
export const shortcutOf = ({ shortcut }: Command) => (shortcut === undefined ? {} : { shortcut });

export interface CommandSet {
  id: string;
  label: string;
  /** Items between two separators of the menu. */
  groups: readonly (readonly Command[])[];
}

const hasSelection = (state: EditorState) => state.selection.length > 0;
const selectionIs = (test: "visible" | "locked", value: boolean) => (state: EditorState) =>
  state.scene.objects.some((object) => state.selection.includes(object.id) && object[test] === value);

const toggle = (
  id: string,
  label: string,
  name: "wireOverlay" | "grid" | "quad" | "loop" | "autoKey" | "singleKeys",
  shortcut?: string,
): Command => ({
  id,
  label,
  type: "checkbox",
  ...(shortcut && { shortcut }),
  checked: (state) => state[name],
  run: () => setState({ [name]: !getState()[name] }),
});

const choice = <Name extends "tool" | "space" | "shading">(
  name: Name,
  value: EditorState[Name],
  label: string,
  shortcut?: string,
): Command => ({
  id: `${name}-${value}`,
  label,
  type: "radio",
  ...(shortcut && { shortcut }),
  checked: (state) => state[name] === value,
  run: () => setState({ [name]: value }),
});

const view = (preset: CameraPreset, shortcut?: string): Command => ({
  id: `view-${preset}`,
  label: `${preset[0]!.toUpperCase()}${preset.slice(1)}`,
  ...(shortcut && { shortcut }),
  run: () => {
    const { cameras, activeCamera } = getState();
    setState({
      cameras: cameras.map((camera, index) =>
        index === activeCamera ? { ...camera, ...presetAngles[preset], orthographic: true } : camera,
      ),
    });
  },
});

const setProjection = (orthographic: boolean) => {
  const { cameras, activeCamera } = getState();
  setState({
    cameras: cameras.map((camera, index) => (index === activeCamera ? { ...camera, orthographic } : camera)),
  });
};

const density = (value: DensityName, label: string): Command => ({
  id: `density-${value}`,
  label,
  type: "radio",
  checked: () => getDensity() === value,
  run: () => setDensity(value),
});

const goToFrame = (frame: number) =>
  setState({ frame: Math.min(getState().scene.length, Math.max(0, Math.round(frame))), playing: false });

/** Goes to the next or the previous key of the selected objects, or of all objects. */
function goToKey(direction: 1 | -1) {
  const { scene, selection, frame } = getState();
  const tracks = scene.tracks.filter(({ object }) => selection.length === 0 || selection.includes(object));
  const frames = tracks.flatMap(({ keys }) => keys.map((key) => key.frame));
  const found = frames.filter((entry) => (entry - frame) * direction > 0.001);
  if (found.length > 0) goToFrame(direction > 0 ? Math.min(...found) : Math.max(...found));
}

const add = (kind: ObjectKind): Command => ({
  id: `add-${kind}`,
  label: kindLabels[kind],
  run: () => void addObject(kind),
});

export const commandSets: readonly CommandSet[] = [
  {
    id: "file",
    label: "File",
    groups: [
      [
        {
          id: "open-example",
          label: "Open example",
          shortcut: "mod+shift+o",
          run: () => setState({ dialog: "examples" }),
        },
        { id: "import", label: "Import scene", shortcut: "mod+o", run: () => setState({ dialog: "import" }) },
        { id: "export", label: "Export scene", shortcut: "mod+e", run: () => setState({ dialog: "export" }) },
      ],
    ],
  },
  {
    id: "edit",
    label: "Edit",
    groups: [
      [
        { id: "undo", label: "Undo", shortcut: "mod+z", run: undo, enabled: ({ cursor }) => cursor > 0 },
        {
          id: "redo",
          label: "Redo",
          shortcut: "mod+shift+z",
          otherShortcut: "mod+y",
          run: redo,
          enabled: ({ cursor, history }) => cursor < history.length - 1,
        },
      ],
      [
        { id: "copy", label: "Copy", shortcut: "mod+c", run: copySelection, enabled: hasSelection },
        { id: "paste", label: "Paste", shortcut: "mod+v", run: paste },
        {
          id: "duplicate",
          label: "Duplicate",
          shortcut: "mod+d",
          run: duplicateSelection,
          enabled: hasSelection,
        },
        {
          id: "delete",
          label: "Delete",
          shortcut: "Delete",
          otherShortcut: "Backspace",
          run: () => void removeObjects(),
          enabled: hasSelection,
        },
      ],
      [
        {
          id: "select-all",
          label: "Select all",
          shortcut: "mod+a",
          run: () =>
            select(
              getState()
                .scene.objects.filter(({ locked }) => !locked)
                .map(({ id }) => id),
            ),
        },
        {
          id: "select-none",
          label: "Select none",
          shortcut: "Escape",
          otherShortcut: "mod+shift+a",
          run: () => select([]),
          enabled: hasSelection,
        },
        {
          id: "select-same-material",
          label: "Select same material",
          enabled: hasSelection,
          run: () => {
            const { scene, material } = getState();
            select(
              scene.objects
                .filter((object) => object.material === material && !object.locked)
                .map(({ id }) => id),
            );
          },
        },
      ],
    ],
  },
  {
    id: "object",
    label: "Object",
    groups: [
      [
        { id: "group", label: "Group", shortcut: "mod+g", run: groupSelection, enabled: hasSelection },
        {
          id: "ungroup",
          label: "Ungroup",
          shortcut: "mod+shift+g",
          run: ungroupSelection,
          enabled: ({ scene, selection }) =>
            scene.objects.some(({ id, kind }) => kind === "group" && selection.includes(id)),
        },
      ],
      [
        {
          id: "hide",
          label: "Hide",
          shortcut: "H",
          run: () => setVisible(getState().selection, false),
          enabled: selectionIs("visible", true),
        },
        {
          id: "show-all",
          label: "Show all",
          shortcut: "shift+h",
          run: () => {
            const hidden = getState().scene.objects.filter(({ visible }) => !visible);
            setVisible(
              hidden.map(({ id }) => id),
              true,
            );
          },
          enabled: ({ scene }) => scene.objects.some(({ visible }) => !visible),
        },
        {
          id: "lock",
          label: "Lock",
          shortcut: "L",
          run: () => setLocked(getState().selection, true),
          enabled: selectionIs("locked", false),
        },
        {
          id: "unlock",
          label: "Unlock",
          shortcut: "shift+l",
          run: () => setLocked(getState().selection, false),
          enabled: selectionIs("locked", true),
        },
      ],
      [
        {
          id: "move-up",
          label: "Move up in tree",
          shortcut: "alt+ArrowUp",
          run: () => reorder("up"),
          enabled: hasSelection,
        },
        {
          id: "move-down",
          label: "Move down in tree",
          shortcut: "alt+ArrowDown",
          run: () => reorder("down"),
          enabled: hasSelection,
        },
        {
          id: "move-in",
          label: "Move into object above",
          shortcut: "alt+ArrowRight",
          run: () => reorder("in"),
          enabled: hasSelection,
        },
        {
          id: "move-out",
          label: "Move out of parent",
          shortcut: "alt+ArrowLeft",
          run: () => reorder("out"),
          enabled: hasSelection,
        },
      ],
    ],
  },
  {
    id: "add",
    label: "Add",
    groups: [meshKinds.map(add), lightKinds.map(add), [{ ...add("group"), label: "Empty group" }]],
  },
  {
    id: "tools",
    label: "Tools",
    groups: [
      [
        choice("tool", "select", "Select", "Q"),
        choice("tool", "move", "Move", "W"),
        choice("tool", "rotate", "Rotate", "E"),
        choice("tool", "scale", "Scale", "R"),
      ],
      [choice("space", "world", "World axes"), choice("space", "local", "Local axes")],
      [
        {
          id: "swap-axes",
          label: "Change axes",
          shortcut: "X",
          run: () => setState({ space: getState().space === "world" ? "local" : "world" }),
        },
        {
          id: "snap",
          label: "Snap",
          shortcut: "S",
          type: "checkbox",
          checked: ({ snap }) => snap.on,
          run: () => setState({ snap: { ...getState().snap, on: !getState().snap.on } }),
        },
      ],
    ],
  },
  {
    id: "view",
    label: "View",
    groups: [
      [
        {
          id: "frame-selection",
          label: "Show selection",
          shortcut: "F",
          run: () => frameObjects(getState().selection),
          enabled: hasSelection,
        },
        {
          id: "frame-all",
          label: "Show all objects",
          shortcut: "A",
          run: () =>
            frameObjects(
              getState()
                .scene.objects.filter(({ locked }) => !locked)
                .map(({ id }) => id),
            ),
        },
      ],
      [
        choice("shading", "shaded", "Shaded", "4"),
        choice("shading", "clay", "Clay", "5"),
        choice("shading", "wireframe", "Wireframe", "6"),
      ],
      [
        toggle("wire-overlay", "Edges", "wireOverlay", "Z"),
        toggle("grid", "Grid", "grid", "G"),
        toggle("quad", "Four views", "quad", "V"),
      ],
      [
        { id: "panels", label: "Show or hide panels", shortcut: "mod+b", run: togglePanels },
        { id: "reset-layout", label: "Reset layout", run: resetLayout },
      ],
    ],
  },
  {
    id: "camera",
    label: "Camera",
    groups: [
      [view("front", "1"), view("right", "2"), view("top", "3"), view("back"), view("left"), view("bottom")],
      [
        {
          id: "perspective",
          label: "Perspective",
          type: "radio",
          checked: ({ cameras, activeCamera }) => !cameras[activeCamera]!.orthographic,
          run: () => setProjection(false),
        },
        {
          id: "orthographic",
          label: "Orthographic",
          type: "radio",
          checked: ({ cameras, activeCamera }) => cameras[activeCamera]!.orthographic,
          run: () => setProjection(true),
        },
        {
          id: "swap-projection",
          label: "Change projection",
          shortcut: "O",
          run: () => setProjection(!getState().cameras[getState().activeCamera]!.orthographic),
        },
      ],
      [
        { id: "zoom-in", label: "Zoom in", shortcut: "+", otherShortcut: "=", run: () => zoom(0.85) },
        { id: "zoom-out", label: "Zoom out", shortcut: "-", run: () => zoom(1 / 0.85) },
        { id: "orbit-left", label: "Turn left", shortcut: "shift+ArrowLeft", run: () => orbit(-15, 0) },
        { id: "orbit-right", label: "Turn right", shortcut: "shift+ArrowRight", run: () => orbit(15, 0) },
        { id: "orbit-up", label: "Turn up", shortcut: "shift+ArrowUp", run: () => orbit(0, 15) },
        { id: "orbit-down", label: "Turn down", shortcut: "shift+ArrowDown", run: () => orbit(0, -15) },
      ],
    ],
  },
  {
    id: "animation",
    label: "Animation",
    groups: [
      [
        {
          id: "play",
          label: "Play or pause",
          shortcut: "Space",
          run: () => {
            const { playing, frame, scene } = getState();
            setState({ playing: !playing, ...(!playing && frame >= scene.length && { frame: 0 }) });
          },
        },
        toggle("loop", "Repeat", "loop"),
      ],
      [
        { id: "first-frame", label: "First frame", shortcut: "Home", run: () => goToFrame(0) },
        {
          id: "previous-frame",
          label: "Previous frame",
          shortcut: ",",
          run: () => goToFrame(getState().frame - 1),
        },
        { id: "next-frame", label: "Next frame", shortcut: ".", run: () => goToFrame(getState().frame + 1) },
        {
          id: "last-frame",
          label: "Last frame",
          shortcut: "End",
          run: () => goToFrame(getState().scene.length),
        },
        { id: "previous-key", label: "Previous key", shortcut: "J", run: () => goToKey(-1) },
        { id: "next-key", label: "Next key", shortcut: "K", run: () => goToKey(1) },
      ],
      [
        {
          id: "insert-key",
          label: "Insert keys for selection",
          shortcut: "I",
          run: () => insertKeys(),
          enabled: hasSelection,
        },
        toggle("auto-key", "Automatic keys", "autoKey"),
      ],
    ],
  },
  {
    id: "density",
    label: "Density",
    groups: [
      [density("comfortable", "Comfortable"), density("compact", "Compact"), density("dense", "Dense")],
    ],
  },
  {
    id: "help",
    label: "Help",
    groups: [
      [
        {
          id: "palette",
          label: "Find command",
          shortcut: "mod+k",
          run: () => setState({ dialog: "palette" }),
        },
        {
          id: "shortcuts",
          label: "Keyboard shortcuts",
          shortcut: "?",
          run: () => setState({ dialog: "shortcuts" }),
        },
        toggle("single-keys", "Shortcuts with one key", "singleKeys"),
      ],
    ],
  },
];

export const commands: readonly Command[] = commandSets.flatMap(({ groups }) => groups.flat());

export function findCommand(id: string): Command {
  const command = commands.find((entry) => entry.id === id);
  if (!command) throw new Error(`There is no command ${id}.`);
  return command;
}

export function runCommand(command: Command): void {
  if (command.enabled?.(getState()) ?? true) command.run();
}

/** Arrow keys move the selection while the viewport has the focus. */
export function nudgeWithKey(key: string): boolean {
  const { snap, selection } = getState();
  const step = snap.on ? snap.move : 0.1;
  const offsets: Record<string, readonly [number, number, number]> = {
    ArrowLeft: [-step, 0, 0],
    ArrowRight: [step, 0, 0],
    ArrowUp: [0, 0, -step],
    ArrowDown: [0, 0, step],
    PageUp: [0, step, 0],
    PageDown: [0, -step, 0],
  };
  const offset = offsets[key];
  if (!offset || selection.length === 0) return false;
  nudge(offset, `nudge:${key}`);
  return true;
}
