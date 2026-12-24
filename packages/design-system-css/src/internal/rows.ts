import { eventElement, rootOf } from "./dom.js";
import { findTypeaheadMatch } from "./typeahead.js";

/** A row that the focus can reach. */
export interface RowModel {
  id: string;
  label: string;
  /** False for a disabled row, and for all rows of a tree with links. */
  selectable: boolean;
}

/** What the shared behavior of Tree and Listbox reads and changes. Each adapter keeps the state itself. */
export interface RowsContext<Row extends RowModel = RowModel> {
  root: HTMLElement;
  /** The visible rows from top to bottom. */
  rows: readonly Row[];
  /** IDs of the selected rows. The last one is the active one. */
  value: readonly string[];
  multiple: boolean;
  typeahead: boolean;
  setValue(value: string[]): void;
  setFocused(id: string): void;
  onOpen?: ((id: string) => void) | undefined;
}

/** What the shared behavior of Tree and Listbox keeps between two events. No markup depends on it. */
export interface RowsMemory {
  /** Start of a range. */
  anchor: string | null;
  query: string;
  queryTime: number;
  /** The row that has the focus, and its position. */
  element: HTMLElement | null;
  index: number;
  /** ID of the row that gets the focus back after the next update. */
  refocus: string | null;
  /** The active row after the last update. `undefined` before the first one. */
  active: string | null | undefined;
  /** The active row was not visible yet. */
  pending: boolean;
}

/** Creates the memory of one Tree or Listbox. */
export function createRowsMemory(): RowsMemory {
  return {
    anchor: null,
    query: "",
    queryTime: 0,
    element: null,
    index: 0,
    refocus: null,
    active: undefined,
    pending: false,
  };
}

const rowSelector = ".cf-tree__row, .cf-listbox__option";

/** The element of a row, or null if it is not in the document. */
export function findRowElement(root: HTMLElement, id: string): HTMLElement | null {
  for (const element of root.querySelectorAll<HTMLElement>(rowSelector))
    if (element.dataset.value === id) return element;
  return null;
}

/** The row element that contains the target of the event. */
export function eventRowElement(root: HTMLElement, event: Event): HTMLElement | null {
  const element = eventElement(event)?.closest<HTMLElement>(rowSelector) ?? null;
  return element && root.contains(element) ? element : null;
}

/** The row that Tab reaches: the last one with the focus, the active one, or the first one. */
export function getRowTabStop<Row extends RowModel>(
  rows: readonly Row[],
  focused: string | null,
  value: readonly string[],
): Row | undefined {
  const active = value.at(-1);
  return rows.find(({ id }) => id === focused) ?? rows.find(({ id }) => id === active) ?? rows[0];
}

/** Changes the selection as a click on the row does. */
export function selectRow(
  context: RowsContext,
  memory: RowsMemory,
  id: string,
  { toggle = false, extend = false } = {},
): void {
  const { rows, value, multiple } = context;
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0 || !rows[index]!.selectable) return;
  let next = [id];
  if (multiple && extend) {
    const anchor = rows.findIndex((row) => row.id === (memory.anchor ?? value.at(-1)));
    const start = anchor < 0 ? index : anchor;
    const range = rows.slice(Math.min(start, index), Math.max(start, index) + 1);
    // The row at the end of the range is the active one.
    next = [...range.filter((row) => row.selectable && row.id !== id).map((row) => row.id), id];
  } else {
    memory.anchor = id;
    if (multiple && toggle)
      next = value.includes(id) ? value.filter((entry) => entry !== id) : [...value, id];
  }
  if (next.length !== value.length || next.some((entry, position) => entry !== value[position]))
    context.setValue(next);
}

/** Selects the row of a click. A finger has no modifier keys, so it adds and removes rows. */
export function clickRow(context: RowsContext, memory: RowsMemory, event: MouseEvent, id: string): void {
  selectRow(context, memory, id, {
    toggle: event.ctrlKey || event.metaKey || (event as PointerEvent).pointerType === "touch",
    extend: event.shiftKey,
  });
}

/** Moves the focus to a row. The selection follows, except with Control or Command. */
export function moveToRow(
  context: RowsContext,
  memory: RowsMemory,
  event: KeyboardEvent,
  row: RowModel | undefined,
): void {
  if (!row) return;
  context.setFocused(row.id);
  findRowElement(context.root, row.id)?.focus();
  if (!event.ctrlKey && !event.metaKey) selectRow(context, memory, row.id, { extend: event.shiftKey });
}

/** Handles the keys that Tree and Listbox share. Returns whether it used the key. */
export function handleRowKey(
  context: RowsContext,
  memory: RowsMemory,
  event: KeyboardEvent,
  id: string,
): boolean {
  const { rows } = context;
  const { key } = event;
  const command = event.ctrlKey || event.metaKey;
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0 || event.altKey || event.isComposing) return false;
  const typing = memory.query !== "" && event.timeStamp - memory.queryTime < 500;
  const labels = rows.map((row) => row.label);
  // A space is a part of the typed text only if a label has it there.
  const typesSpace =
    typing && !command && !event.shiftKey && findTypeaheadMatch(labels, `${memory.query} `, index) >= 0;

  if (key === "ArrowDown") moveToRow(context, memory, event, rows[index + 1]);
  else if (key === "ArrowUp") moveToRow(context, memory, event, rows[index - 1]);
  else if (key === "Home") moveToRow(context, memory, event, rows[0]);
  else if (key === "End") moveToRow(context, memory, event, rows.at(-1));
  else if (key === " " && !typesSpace) {
    selectRow(context, memory, id, { toggle: !event.shiftKey, extend: event.shiftKey });
  } else if (key.toLowerCase() === "a" && command && !event.shiftKey && context.multiple) {
    const all = rows.filter((row) => row.selectable).map((row) => row.id);
    if (all.some((entry) => !context.value.includes(entry))) context.setValue(all);
  } else if (key.length === 1 && !command && context.typeahead) {
    memory.query = typing ? memory.query + key : key;
    memory.queryTime = event.timeStamp;
    // Shift is a part of the letter here, and not a range.
    const row = rows[findTypeaheadMatch(labels, memory.query, index)];
    if (row && row.id !== id) {
      context.setFocused(row.id);
      findRowElement(context.root, row.id)?.focus();
      selectRow(context, memory, row.id);
    }
  } else return false;
  event.preventDefault();
  return true;
}

/** Remembers the row that has the focus. Returns whether the focus is in the rows. */
export function trackRowFocus(context: RowsContext, memory: RowsMemory, event: FocusEvent): boolean {
  const element = eventRowElement(context.root, event);
  if (event.type === "focusin") {
    memory.element = element;
    const id = element?.dataset.value;
    memory.index = Math.max(
      0,
      context.rows.findIndex((row) => row.id === id),
    );
    if (id !== undefined) context.setFocused(id);
    return element !== null;
  }
  const next = event.relatedTarget as Node | null;
  if (next && context.root.contains(next)) return true;
  // A row that is removed with the focus gives it to another row. A row that stays has lost it.
  queueMicrotask(() => {
    if (memory.element === element && element?.isConnected) memory.element = null;
  });
  return false;
}

/** Scrolls the nearest area that scrolls, but not the page. */
function revealRow(element: HTMLElement): void {
  const { body, documentElement, defaultView } = element.ownerDocument;
  for (
    let area = element.parentElement;
    area && area !== body && area !== documentElement;
    area = area.parentElement
  ) {
    const overflow = defaultView?.getComputedStyle(area).overflowY;
    if ((overflow !== "auto" && overflow !== "scroll") || area.scrollHeight <= area.clientHeight) continue;
    const frame = area.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    if (box.top < frame.top) area.scrollTop -= frame.top - box.top;
    else if (box.bottom > frame.bottom) area.scrollTop += box.bottom - frame.bottom;
    return;
  }
}

/**
 * Call it after each change of the rows or the selection. It returns the focus after its row was removed or moved,
 * and shows a row that was selected from outside. `reveal` opens the parents of that row.
 */
export function updateRows(
  context: RowsContext,
  memory: RowsMemory,
  reveal?: (id: string, first: boolean) => void,
): void {
  const { root, rows, value } = context;
  const focused = rootOf(root).activeElement;
  const removed = memory.element?.isConnected === false ? memory.element.dataset.value : undefined;
  const lost = memory.refocus ?? removed;
  memory.refocus = null;
  if (removed !== undefined) memory.element = null;
  if (lost !== undefined) {
    if (!focused || focused === root.ownerDocument.body) {
      const row = rows.find(({ id }) => id === lost) ?? rows[Math.min(memory.index, rows.length - 1)];
      if (row) {
        context.setFocused(row.id);
        findRowElement(root, row.id)?.focus();
      }
    }
  }

  const active = value.at(-1) ?? null;
  const first = memory.active === undefined;
  const changed = active !== memory.active;
  memory.active = active;
  if (changed) memory.pending = active !== null;
  if (!memory.pending || active === null) return;
  if (!first && root.contains(rootOf(root).activeElement)) {
    memory.pending = false;
    return;
  }
  if (changed) reveal?.(active, first);
  const element = findRowElement(root, active);
  if (!element || !rows.some(({ id }) => id === active)) return;
  memory.pending = false;
  if (!first) {
    memory.anchor = active;
    context.setFocused(active);
  }
  revealRow(element);
}
