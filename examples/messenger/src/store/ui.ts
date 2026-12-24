import { useSyncExternalStore } from "react";

/** Dialogs and menus that several parts of the page open. */
export type Dialog =
  | { name: "forward"; chat: string; ids: readonly string[] }
  | { name: "reaction"; chat: string; id: string }
  | { name: "poll" | "place" | "contact" | "members"; chat: string }
  | { name: "profile"; person: string }
  | { name: "sticker"; id: string }
  | { name: "chat" | "group" | "settings" }
  | null;

let dialog: Dialog = null;
const listeners = new Set<() => void>();

export function openDialog(next: Dialog): void {
  dialog = next;
  for (const listener of listeners) listener();
}
export const closeDialog = () => openDialog(null);

export function useDialog(): Dialog {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => dialog,
  );
}
