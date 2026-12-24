import { useSyncExternalStore } from "react";
import { examples } from "../scene/examples";
import { parseScene } from "../scene/file";
import type { Scene, Vec3 } from "../scene/types";
import { defaultCameras, type Camera } from "../viewport/camera";

export type Tool = "select" | "move" | "rotate" | "scale";
export type Shading = "shaded" | "clay" | "wireframe";
export type DialogName = "palette" | "shortcuts" | "import" | "export" | "examples" | null;

export interface HistoryEntry {
  id: number;
  label: string;
  scene: Scene;
  mergeKey: string | undefined;
  time: number;
}

export interface LogLine {
  id: number;
  tone: "input" | "output" | "error";
  text: string;
}

export interface EditorState {
  /** Always the scene of the current history entry. */
  scene: Scene;
  history: readonly HistoryEntry[];
  cursor: number;
  /** IDs in the order of selection. The last one is the active object. */
  selection: readonly string[];
  material: string;
  tool: Tool;
  space: "world" | "local";
  snap: { on: boolean; move: number; rotate: number; scale: number };
  shading: Shading;
  wireOverlay: boolean;
  grid: boolean;
  quad: boolean;
  cameras: readonly Camera[];
  activeCamera: number;
  frame: number;
  playing: boolean;
  loop: boolean;
  autoKey: boolean;
  pointer: Vec3 | null;
  log: readonly LogLine[];
  dialog: DialogName;
  singleKeys: boolean;
  saved: boolean;
}

const SCENE_KEY = "scene-editor-scene";
const SETTINGS_KEY = "scene-editor-settings";
const settingNames = [
  "tool",
  "space",
  "snap",
  "shading",
  "wireOverlay",
  "grid",
  "quad",
  "loop",
  "singleKeys",
] as const;
const MAX_HISTORY = 200;
const MERGE_TIME = 1000;

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function initialState(): EditorState {
  const saved = readStorage(SCENE_KEY);
  const parsed = saved ? parseScene(saved) : undefined;
  const scene = parsed && "scene" in parsed ? parsed.scene : examples[0]!.build();
  const defaults: EditorState = {
    scene,
    history: [{ id: 0, label: `Open ${scene.name}`, scene, mergeKey: undefined, time: Date.now() }],
    cursor: 0,
    selection: [],
    material: scene.materials[0]!.id,
    tool: "move",
    space: "world",
    snap: { on: false, move: 0.25, rotate: 15, scale: 0.1 },
    shading: "shaded",
    wireOverlay: false,
    grid: true,
    quad: false,
    cameras: defaultCameras,
    activeCamera: 0,
    frame: 0,
    playing: false,
    loop: true,
    autoKey: false,
    pointer: null,
    log: [{ id: 0, tone: "output", text: "Type help for the list of commands." }],
    dialog: null,
    singleKeys: true,
    saved: true,
  };
  try {
    return { ...defaults, ...(JSON.parse(readStorage(SETTINGS_KEY) ?? "{}") as Partial<EditorState>) };
  } catch {
    return defaults;
  }
}

let state = initialState();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;

export const getState = () => state;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setState(change: Partial<EditorState>): void {
  const previous = state;
  state = { ...state, ...change };
  if (state.scene !== previous.scene) {
    const ids = new Set(state.scene.objects.map((object) => object.id));
    if (state.selection.some((id) => !ids.has(id)))
      state.selection = state.selection.filter((id) => ids.has(id));
    if (!state.scene.materials.some(({ id }) => id === state.material))
      state.material = state.scene.materials[0]!.id;
    state.frame = Math.min(state.frame, state.scene.length);
    state.saved = false;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(save, 400);
  }
  if (settingNames.some((name) => state[name] !== previous[name]))
    writeStorage(
      SETTINGS_KEY,
      JSON.stringify(Object.fromEntries(settingNames.map((name) => [name, state[name]]))),
    );
  for (const listener of listeners) listener();
}

function save() {
  setState({ saved: writeStorage(SCENE_KEY, JSON.stringify(state.scene)) });
}

/** The selector must return the same reference while its part of the state is the same. */
export function useEditor<Value>(selector: (state: EditorState) => Value): Value {
  return useSyncExternalStore(subscribe, () => selector(state));
}

let nextId = 1;

/**
 * Changes the scene and adds an entry to the history. Changes with the same `mergeKey` that follow each other
 * become one entry. A key that starts with `drag:` belongs to one gesture, so a pause does not end it.
 * A field uses `LIVE` for each step and calls `finishEdit` at the end.
 */
export function edit(label: string, change: (scene: Scene) => Scene, mergeKey?: string): void {
  const scene = change(state.scene);
  if (scene === state.scene) return;
  const time = Date.now();
  const last = state.history[state.cursor]!;
  const merges =
    mergeKey !== undefined &&
    last.mergeKey === mergeKey &&
    (mergeKey.startsWith("drag:") || time - last.time < MERGE_TIME);
  const kept = state.history.slice(0, merges ? state.cursor : state.cursor + 1);
  const entry = { id: merges ? last.id : nextId++, label, scene, mergeKey, time };
  const history = [...kept, entry].slice(-MAX_HISTORY);
  setState({ scene, history, cursor: history.length - 1 });
}

export const LIVE = "drag:field";

/** The next change of a field gets its own entry. Use it as `onValueCommit`. */
export function finishEdit(): void {
  const last = state.history[state.cursor]!;
  if (last.mergeKey === LIVE)
    setState({ history: state.history.with(state.cursor, { ...last, mergeKey: undefined }) });
}

export function goToHistory(cursor: number): void {
  const entry = state.history[cursor];
  if (entry) setState({ cursor, scene: entry.scene });
}

export const undo = () => goToHistory(state.cursor - 1);
export const redo = () => goToHistory(state.cursor + 1);

export function print(text: string, tone: LogLine["tone"] = "output"): void {
  setState({ log: [...state.log, { id: nextId++, tone, text }].slice(-300) });
}
