import { useSyncExternalStore } from "react";
import { createSeed, defaultFolders } from "../data/seed";
import type { Chat, Folder, Message, Settings, State } from "../types";
import { readStorage, removeStorage, writeStorage } from "./storage";

const KEY = "messenger-state";

/** Only the differences from the seed. The long conversation would not fit. */
interface Saved {
  version: 1;
  seededAt: number;
  chats: Record<string, Chat>;
  changed: Record<string, Message[]>;
  removed: Record<string, string[]>;
  folders: readonly Folder[];
  settings: Settings;
  events: number;
  lastChat: string;
}

const defaultSettings: Settings = { notify: false, activity: true };

function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(readStorage(KEY) ?? "null") as Saved | null;
    return saved?.version === 1 ? saved : null;
  } catch {
    return null;
  }
}

export const byTime = (left: Message, right: Message) => left.time - right.time;

let seed: ReturnType<typeof createSeed>;

function createState(): State {
  const saved = readSaved();
  const seededAt = saved?.seededAt ?? Date.now();
  seed = createSeed(seededAt);
  const messages = { ...seed.messages };
  for (const id of new Set([...Object.keys(saved?.changed ?? {}), ...Object.keys(saved?.removed ?? {})])) {
    const removed = new Set(saved?.removed[id]);
    // The page closed before these messages were sent.
    const changed = new Map(
      saved?.changed[id]?.map((message) => [
        message.id,
        message.status === "sending" ? { ...message, status: "failed" as const } : message,
      ]),
    );
    const list = (messages[id] ?? [])
      .filter((message) => !removed.has(message.id))
      .map((message) => {
        const change = changed.get(message.id);
        changed.delete(message.id);
        return change ?? message;
      });
    messages[id] = [...list, ...changed.values()].sort(byTime);
  }
  return {
    seededAt,
    chats: saved?.chats ?? seed.chats,
    messages,
    folders: saved?.folders ?? defaultFolders,
    settings: { ...defaultSettings, ...saved?.settings },
    typing: {},
    events: saved?.events ?? 0,
    lastChat: saved?.lastChat ?? "ridge",
    saved: true,
  };
}

let state = createState();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function save(): void {
  clearTimeout(timer);
  timer = undefined;
  const changed: Saved["changed"] = {};
  const removed: Saved["removed"] = {};
  for (const [id, list] of Object.entries(state.messages)) {
    const original = seed.messages[id] ?? [];
    if (list === original) continue;
    const known = new Set(original);
    const ids = new Set(list.map((message) => message.id));
    changed[id] = list.filter((message) => !known.has(message));
    removed[id] = original.filter((message) => !ids.has(message.id)).map((message) => message.id);
  }
  const { seededAt, chats, folders, settings, events, lastChat } = state;
  const value: Saved = { version: 1, seededAt, chats, changed, removed, folders, settings, events, lastChat };
  const saved = writeStorage(KEY, JSON.stringify(value));
  if (saved !== state.saved) publish({ ...state, saved });
}

function publish(next: State): void {
  state = next;
  for (const listener of listeners) listener();
}

export const getState = () => state;

export function setState(change: Partial<State> | ((current: State) => Partial<State>)): void {
  publish({ ...state, ...(typeof change === "function" ? change(state) : change) });
  timer ??= setTimeout(save, 300);
}

/** Saves the last changes before the page closes. */
export const saveNow = () => {
  if (timer !== undefined) save();
};

/** Starts again with the first data. */
export function resetState(): void {
  clearTimeout(timer);
  timer = undefined;
  removeStorage(KEY);
  publish(createState());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The selector must return a part of the state, not a new object. */
export function useApp<Result>(selector: (state: State) => Result): Result {
  return useSyncExternalStore(subscribe, () => selector(state));
}

/** Size of the saved state in bytes, without files. */
export const getSavedSize = () => (readStorage(KEY) ?? "").length;
