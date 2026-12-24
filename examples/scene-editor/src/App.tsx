import {
  AppShell,
  Button,
  ContextMenu,
  MenuBar,
  SkipLink,
  Splitter,
  ThemeToggle,
  useShortcuts,
  VisuallyHidden,
  type MenuPosition,
} from "@cofob/design-system-react";
import { Menu, Search } from "lucide-react";
import { useState } from "react";
import { commands, findCommand, runCommand } from "./commands";
import { DensityControl } from "./DensityControl";
import { ExamplesDialog } from "./dialogs/ExamplesDialog";
import { ExportDialog, ImportDialog } from "./dialogs/FileDialogs";
import { Palette } from "./dialogs/Palette";
import { ShortcutsDialog } from "./dialogs/ShortcutsDialog";
import { columnPanes, Groups, type OpenMenu } from "./Dock";
import { barMenus, contextGroups } from "./menus";
import { StatusLine } from "./StatusLine";
import { useDensity } from "./store/density";
import { setSizes, useLayout, usePlan } from "./store/layout";
import { getState, setState, useEditor } from "./store/store";
import { Toolbar } from "./Toolbar";
import { Viewport } from "./viewport/Viewport";

const columnWidths = { comfortable: 340, compact: 290, dense: 256 };
const bottomHeights = { comfortable: 300, compact: 250, dense: 210 };

const shortcuts = Object.fromEntries(
  commands.flatMap((command) =>
    [command.shortcut, command.otherShortcut]
      .filter((shortcut) => shortcut !== undefined)
      .map((shortcut) => [
        shortcut,
        () => {
          // Copying selected text keeps its usual meaning.
          if (command.id === "copy" && !getSelection()?.isCollapsed) return false;
          return runCommand(command);
        },
      ]),
  ),
);

const run = (id: string) => runCommand(findCommand(id));

function MenuRow({ narrow }: { narrow: boolean }) {
  const state = useEditor((current) => current);
  return (
    <div className="menu-row">
      <VisuallyHidden as="h1">Scene editor</VisuallyHidden>
      {narrow ? (
        <Button size="sm" variant="ghost" startIcon={Menu} onClick={() => setState({ dialog: "palette" })}>
          Menu
        </Button>
      ) : (
        <MenuBar label="Main menu" size="sm" items={barMenus(state)} onSelect={({ id }) => run(id)} />
      )}
      <span className="menu-row__name">{state.scene.name}</span>
      {!narrow && (
        <Button
          className="menu-row__find"
          size="sm"
          variant="ghost"
          startIcon={Search}
          onClick={() => setState({ dialog: "palette" })}
        >
          Find command
        </Button>
      )}
      {!narrow && (
        <div className="menu-row__density">
          <DensityControl />
        </div>
      )}
      <ThemeToggle />
    </div>
  );
}

/** The menu for the selection reads the state when it opens. */
function SceneMenu({ position, onOpenMenu }: { position: MenuPosition | null; onOpenMenu: OpenMenu }) {
  const state = getState();
  return (
    <ContextMenu
      label={state.selection.length > 0 ? "Selected objects" : "Scene"}
      size="sm"
      items={contextGroups(state)}
      position={position}
      onPositionChange={onOpenMenu}
      onSelect={({ id }) => run(id)}
    />
  );
}

export function App() {
  const density = useDensity();
  const plan = usePlan();
  const { sizes, hidden } = useLayout();
  const [menu, setMenu] = useState<MenuPosition | null>(null);
  const singleKeys = useEditor((state) => state.singleKeys);
  useShortcuts(shortcuts, { singleKeys });

  const landscape = plan.name === "landscape";
  const narrow = plan.name === "narrow" || landscape;
  const width = columnWidths[density] * (plan.name === "ultra" ? 1.15 : 1);
  const bottom = narrow
    ? Math.round(innerHeight * 0.42)
    : Math.max(bottomHeights[density], Math.round(innerHeight * 0.24));

  const center = (
    <Splitter
      orientation={landscape ? "horizontal" : "vertical"}
      value={sizes}
      onValueChange={setSizes}
      panes={[
        {
          id: "view",
          content: <Viewport onOpenMenu={setMenu} />,
        },
        ...(hidden
          ? []
          : [
              {
                id: `${plan.name}-bottom`,
                label: landscape ? "Width of panels" : "Height of bottom panels",
                size: landscape ? ("45%" as const) : bottom,
                min: landscape ? 200 : 120,
                max: "75%" as const,
                content: (
                  <section className="dock" aria-label={narrow ? "Panels" : "Bottom panels"}>
                    <Groups
                      name={`${plan.name}-bottom`}
                      groups={plan.bottom}
                      orientation="horizontal"
                      onOpenMenu={setMenu}
                    />
                  </section>
                ),
              },
            ]),
      ]}
    />
  );

  return (
    <AppShell className="editor">
      <SkipLink targetId="viewport">Skip to 3D view</SkipLink>
      <header className="editor__header">
        <MenuRow narrow={narrow} />
        <Toolbar />
      </header>
      <main className="editor__main">
        <Splitter
          value={sizes}
          onValueChange={setSizes}
          panes={[
            ...(hidden ? [] : columnPanes(plan.name, plan.left, width, setMenu)),
            { id: "center", min: 240, content: center },
            ...(hidden ? [] : columnPanes(plan.name, plan.right, width, setMenu)),
          ]}
        />
      </main>
      <StatusLine />
      <Palette />
      <ExamplesDialog />
      <ImportDialog />
      <ExportDialog />
      <ShortcutsDialog />
      <SceneMenu position={menu} onOpenMenu={setMenu} />
    </AppShell>
  );
}
