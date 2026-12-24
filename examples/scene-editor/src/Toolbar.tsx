import {
  ButtonGroup,
  DropdownMenu,
  IconButton,
  NumberField,
  Popover,
  SegmentedControl,
  Separator,
  ToggleGroup,
  type LucideIcon,
} from "@cofob/design-system-react";
import {
  Boxes,
  Copy,
  Diamond,
  Focus,
  Grid2x2,
  Grid3x3,
  Group,
  Magnet,
  MousePointer2,
  Move3d,
  PanelsTopLeft,
  Pause,
  Play,
  Plus,
  Redo2,
  Rotate3d,
  Scale3d,
  Settings2,
  Trash2,
  Undo2,
  Ungroup,
} from "lucide-react";
import type { ReactNode } from "react";
import { findCommand, shortcutOf, runCommand } from "./commands";
import { barMenus } from "./menus";
import { setState, useEditor, type EditorState, type Shading, type Tool } from "./store/store";

/** A command as an icon. */
function CommandButton({ id, icon, label }: { id: string; icon: LucideIcon; label?: string }) {
  const command = findCommand(id);
  const enabled = useEditor((state) => command.enabled?.(state) ?? true);
  return (
    <IconButton
      size="sm"
      variant="ghost"
      tooltip="bottom"
      label={label ?? command.label}
      icon={icon}
      disabled={!enabled}
      {...shortcutOf(command)}
      onClick={() => runCommand(command)}
    />
  );
}

/** A choice of a toggle group that a command also changes. */
const option = <Value extends string>(value: Value, command: string, icon: ReactNode) => ({
  value,
  label: findCommand(command).label,
  icon,
  ...shortcutOf(findCommand(command)),
});

const tools = [
  option("select", "tool-select", <MousePointer2 />),
  option("move", "tool-move", <Move3d />),
  option("rotate", "tool-rotate", <Rotate3d />),
  option("scale", "tool-scale", <Scale3d />),
];

const snapFields = [
  ["move", "Move", 0.25, 0.01],
  ["rotate", "Rotate, degrees", 5, 1],
  ["scale", "Scale", 0.05, 0.01],
] as const;

function SnapSettings() {
  const snap = useEditor((state) => state.snap);
  return (
    <Popover
      placement="bottom"
      aria-label="Snap steps"
      trigger={<IconButton size="sm" variant="ghost" label="Snap steps" tooltip="bottom" icon={Settings2} />}
    >
      <div className="form-column">
        {snapFields.map(([name, label, step, min]) => (
          <NumberField
            key={name}
            id={`snap-${name}`}
            size="sm"
            label={label}
            value={snap[name]}
            min={min}
            max={180}
            step={step}
            onValueChange={(value) => {
              if (value !== null) setState({ snap: { ...snap, [name]: value } });
            }}
          />
        ))}
      </div>
    </Popover>
  );
}

const viewOptions = [
  option("wireOverlay", "wire-overlay", <Boxes />),
  option("grid", "grid", <Grid3x3 />),
  option("quad", "quad", <Grid2x2 />),
];

export function Toolbar() {
  const state = useEditor((current: EditorState) => current);
  const { tool, space, snap, shading, playing } = state;
  const addMenu = barMenus(state).find(({ id }) => id === "add")!;
  return (
    <div className="toolbar" role="region" aria-label="Tools" tabIndex={-1}>
      <ButtonGroup label="History">
        <CommandButton id="undo" icon={Undo2} />
        <CommandButton id="redo" icon={Redo2} />
      </ButtonGroup>
      <Separator orientation="vertical" />
      <DropdownMenu
        size="sm"
        aria-label="Add"
        items={addMenu.submenu!}
        onSelect={({ id }) => runCommand(findCommand(id))}
        trigger={<IconButton size="sm" variant="ghost" label="Add object" icon={Plus} />}
      />
      <ButtonGroup label="Selected objects">
        <CommandButton id="duplicate" icon={Copy} />
        <CommandButton id="group" icon={Group} />
        <CommandButton id="ungroup" icon={Ungroup} />
        <CommandButton id="delete" icon={Trash2} />
      </ButtonGroup>
      <Separator orientation="vertical" />
      <ToggleGroup
        size="sm"
        label="Tool"
        iconOnly
        tooltip="bottom"
        items={tools}
        value={[tool]}
        onValueChange={([value]) => {
          if (value) setState({ tool: value as Tool });
        }}
      />
      <SegmentedControl
        size="sm"
        label="Axes"
        labelHidden
        options={[
          { value: "world", label: "World" },
          { value: "local", label: "Local" },
        ]}
        value={space}
        onValueChange={(value) => setState({ space: value as EditorState["space"] })}
      />
      <ToggleGroup
        size="sm"
        label="Snap"
        iconOnly
        tooltip="bottom"
        items={[option("snap", "snap", <Magnet />)]}
        value={snap.on ? ["snap"] : []}
        onValueChange={(value) => setState({ snap: { ...snap, on: value.length > 0 } })}
      />
      <SnapSettings />
      <Separator orientation="vertical" />
      <SegmentedControl
        size="sm"
        label="Shading"
        labelHidden
        options={[
          { value: "shaded", label: "Shaded" },
          { value: "clay", label: "Clay" },
          { value: "wireframe", label: "Wireframe" },
        ]}
        value={shading}
        onValueChange={(value) => setState({ shading: value as Shading })}
      />
      <ToggleGroup
        size="sm"
        label="View"
        iconOnly
        tooltip="bottom"
        multiple
        items={viewOptions}
        value={viewOptions.map(({ value }) => value).filter((name) => state[name])}
        onValueChange={(value) =>
          setState(Object.fromEntries(viewOptions.map(({ value: name }) => [name, value.includes(name)])))
        }
      />
      <CommandButton id="frame-selection" icon={Focus} />
      <Separator orientation="vertical" />
      <ButtonGroup label="Animation">
        <CommandButton id="play" icon={playing ? Pause : Play} label={playing ? "Pause" : "Play"} />
        <CommandButton id="insert-key" icon={Diamond} />
      </ButtonGroup>
      <div className="toolbar__end">
        <CommandButton id="panels" icon={PanelsTopLeft} />
      </div>
    </div>
  );
}
