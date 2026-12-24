import type { OpenMenu } from "../Dock";
import type { PanelId } from "../store/layout";
import { AssetsPanel } from "./AssetsPanel";
import { ConsolePanel } from "./ConsolePanel";
import { CurvesPanel } from "./CurvesPanel";
import { HistoryPanel } from "./HistoryPanel";
import { MaterialsPanel } from "./MaterialsPanel";
import { ObjectsPanel } from "./ObjectsPanel";
import { PropertiesPanel } from "./PropertiesPanel";
import { ScenePanel } from "./ScenePanel";
import { TimelinePanel } from "./TimelinePanel";

export const panelTitles: Record<PanelId, string> = {
  scene: "Scene",
  assets: "Assets",
  history: "History",
  properties: "Properties",
  materials: "Materials",
  timeline: "Timeline",
  curves: "Curves",
  objects: "Objects",
  console: "Console",
};

export function PanelContent({ id, onOpenMenu }: { id: PanelId; onOpenMenu: OpenMenu }) {
  switch (id) {
    case "scene":
      return <ScenePanel onOpenMenu={onOpenMenu} />;
    case "assets":
      return <AssetsPanel />;
    case "history":
      return <HistoryPanel />;
    case "properties":
      return <PropertiesPanel />;
    case "materials":
      return <MaterialsPanel />;
    case "timeline":
      return <TimelinePanel />;
    case "curves":
      return <CurvesPanel />;
    case "objects":
      return <ObjectsPanel />;
    case "console":
      return <ConsolePanel />;
  }
}
