import { Splitter, Tabs, type MenuPosition, type SplitterPane } from "@cofob/design-system-react";
import { PanelContent, panelTitles } from "./panels/PanelContent";
import { openTab, setSizes, useLayout, type PanelGroup } from "./store/layout";

export type OpenMenu = (position: MenuPosition | null) => void;

function Group({ group, onOpenMenu }: { group: PanelGroup; onOpenMenu: OpenMenu }) {
  const { tabs } = useLayout();
  const open = tabs[group[0]!] ?? group[0]!;
  return (
    <Tabs
      fullHeight
      label={group.map((id) => panelTitles[id]).join(", ")}
      value={open}
      onValueChange={(id) => openTab(group, id as PanelGroup[number])}
      items={group.map((id) => ({
        id,
        label: panelTitles[id],
        // Only the open panel follows the scene.
        content: id === open ? <PanelContent id={id} onOpenMenu={onOpenMenu} /> : null,
      }))}
    />
  );
}

interface GroupsProps {
  /** Start of the pane IDs. */
  name: string;
  groups: readonly PanelGroup[];
  orientation: "horizontal" | "vertical";
  onOpenMenu: OpenMenu;
}

/** Groups that share the space of a column or of the bottom panels. */
export function Groups({ name, groups, orientation, onOpenMenu }: GroupsProps) {
  const { sizes } = useLayout();
  return (
    <Splitter
      orientation={orientation}
      value={sizes}
      onValueChange={setSizes}
      panes={groups.map((group, index) => ({
        id: `${name}-part-${group[0]!}`,
        label: `Size of ${panelTitles[group[0]!]}`,
        min: "15%",
        ...(index < groups.length - 1 && { size: "50%" }),
        content: <Group group={group} onOpenMenu={onOpenMenu} />,
      }))}
    />
  );
}

/** Columns of panels at one side of the viewport. `width` is for a column that a person did not change. */
export const columnPanes = (
  plan: string,
  columns: readonly (readonly PanelGroup[])[],
  width: number,
  onOpenMenu: OpenMenu,
): SplitterPane[] =>
  columns.map((groups) => {
    const name = `${plan}-${groups[0]![0]!}`;
    return {
      id: name,
      label: `Width of ${panelTitles[groups[0]![0]!]}`,
      size: width,
      min: 200,
      max: 560,
      content: (
        <section
          className="dock"
          aria-label={groups
            .flat()
            .map((id) => panelTitles[id])
            .join(", ")}
        >
          <Groups name={name} groups={groups} orientation="vertical" onOpenMenu={onOpenMenu} />
        </section>
      ),
    };
  });
