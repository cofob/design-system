import { addListener, createCleanup } from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface ValueCommit<Value> {
  /** Remembers a reported value. `from` is the value before it, or undefined if there was no single value. */
  change(from: Value | undefined, to: Value): void;
  /** Reports the last value, if a change is open and the value is not back at its start. */
  commit(): void;
}

/** Joins the steps of one change, such as a drag, to one report at its end. */
export function createValueCommit<Value>(onCommit: (value: Value) => void): ValueCommit<Value> {
  let open: { from: Value | undefined; to: Value } | null = null;
  return {
    change(from, to) {
      open = { from: open ? open.from : from, to };
    },
    commit() {
      const change = open;
      open = null;
      if (change && change.from !== change.to) onCommit(change.to);
    },
  };
}

const vertical = ["ArrowUp", "ArrowDown"];
const horizontal = ["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"];

/**
 * Calls `onCommit` when the person has finished a change of a native input: on its change event, and once for a
 * key that changes the value, after the person releases it.
 */
export function createValueCommitController(input: HTMLInputElement, onCommit: () => void): Controller {
  const cleanup = createCleanup();
  let held = false;
  const release = () => {
    if (!held) return;
    held = false;
    onCommit();
  };
  const keys = input.type === "color" ? [] : input.type === "range" ? [...vertical, ...horizontal] : vertical;
  const changesValue = (event: Event) => keys.includes((event as KeyboardEvent).key);
  cleanup.add(
    addListener(input, "keydown", (event) => {
      if (changesValue(event)) held = true;
    }),
  );
  cleanup.add(
    addListener(input, "keyup", (event) => {
      if (changesValue(event)) release();
    }),
  );
  cleanup.add(addListener(input, "blur", release));
  cleanup.add(
    addListener(input, "change", () => {
      if (!held) onCommit();
    }),
  );
  return cleanup;
}
