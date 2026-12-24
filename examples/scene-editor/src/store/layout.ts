import type { SplitterValue } from "@cofob/design-system-react";
import { useSyncExternalStore } from "react";
import { readStorage, writeStorage } from "./store";

export type PanelId =
  "scene" | "assets" | "history" | "properties" | "materials" | "timeline" | "curves" | "objects" | "console";

/** Panels that share one place are tabs. */
export type PanelGroup = readonly PanelId[];

export interface LayoutPlan {
  name: "landscape" | "narrow" | "medium" | "wide" | "ultra";
  /** Columns from left to right. The groups of a column are below each other. */
  left: readonly (readonly PanelGroup[])[];
  right: readonly (readonly PanelGroup[])[];
  /** Groups next to each other below the viewport. */
  bottom: readonly PanelGroup[];
}

const plans: readonly (LayoutPlan & { minWidth: number })[] = [
  {
    name: "ultra",
    minWidth: 2200,
    left: [[["scene"]], [["assets"], ["history"]]],
    right: [[["properties"]], [["materials"]]],
    bottom: [
      ["timeline", "curves"],
      ["objects", "console"],
    ],
  },
  {
    name: "wide",
    minWidth: 1200,
    left: [[["scene"], ["assets", "history"]]],
    right: [[["properties"], ["materials"]]],
    bottom: [["timeline", "curves", "objects", "console"]],
  },
  {
    name: "medium",
    minWidth: 760,
    left: [],
    right: [
      [
        ["scene", "assets", "history"],
        ["properties", "materials"],
      ],
    ],
    bottom: [["timeline", "curves", "objects", "console"]],
  },
  {
    name: "narrow",
    minWidth: 0,
    left: [],
    right: [],
    bottom: [
      ["scene", "properties", "materials", "assets", "timeline", "curves", "objects", "console", "history"],
    ],
  },
];

export interface LayoutState {
  /** Sizes that a person changed. All splitters use this object, so the ID of each pane is unique. */
  sizes: SplitterValue;
  /** Open tab of each group, by the first panel of the group. */
  tabs: Readonly<Record<string, PanelId>>;
  hidden: boolean;
}

const LAYOUT_KEY = "scene-editor-layout";
const initial: LayoutState = { sizes: {}, tabs: {}, hidden: false };

function load(): LayoutState {
  try {
    return { ...initial, ...(JSON.parse(readStorage(LAYOUT_KEY) ?? "{}") as Partial<LayoutState>) };
  } catch {
    return initial;
  }
}

let state = load();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function change(next: Partial<LayoutState>): void {
  state = { ...state, ...next };
  writeStorage(LAYOUT_KEY, JSON.stringify(state));
  for (const listener of listeners) listener();
}

export const setSizes = (sizes: SplitterValue) => change({ sizes });
export const openTab = (group: PanelGroup, panel: PanelId) =>
  change({ tabs: { ...state.tabs, [group[0]!]: panel }, hidden: false });
export const togglePanels = () => change({ hidden: !state.hidden });
export const resetLayout = () => change(initial);

export const useLayout = () => useSyncExternalStore(subscribe, () => state);

/** A phone on its side has space for the panels only next to the viewport. */
const landscape: LayoutPlan = { ...plans.at(-1)!, name: "landscape" };

function findPlan(): LayoutPlan {
  if (innerWidth < 1000 && innerHeight < 500) return landscape;
  return plans.find(({ minWidth }) => innerWidth >= minWidth)!;
}

export function usePlan(): LayoutPlan {
  return useSyncExternalStore((listener) => {
    addEventListener("resize", listener);
    return () => removeEventListener("resize", listener);
  }, findPlan);
}

/** Shows a panel, in any group that has it. */
export function showPanel(panel: PanelId): void {
  const plan = findPlan();
  const group = [...plan.left.flat(), ...plan.right.flat(), ...plan.bottom].find((entry) =>
    entry.includes(panel),
  );
  if (group) openTab(group, panel);
}
