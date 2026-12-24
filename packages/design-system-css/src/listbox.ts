import { addListener, createAttributeStore, createCleanup, queryAll } from "./internal/dom.js";
import {
  clickRow,
  createRowsMemory,
  eventRowElement,
  findRowElement,
  getRowTabStop,
  handleRowKey,
  trackRowFocus,
  updateRows,
  type RowModel,
  type RowsContext,
  type RowsMemory,
} from "./internal/rows.js";
import type { Controller, ListboxItemModel } from "./types.js";

/** The rows of a listbox for the shared behavior. */
export function getListboxRows(
  items: readonly Pick<ListboxItemModel, "id" | "label" | "disabled">[],
): RowModel[] {
  return items.map(({ id, label, disabled }) => ({ id, label, selectable: !disabled }));
}

/** The events that `handleListboxEvent` handles. */
export const listboxEvents = ["click", "dblclick", "keydown", "focusin", "focusout"] as const;

/** Handles an event of a listbox. The adapters call it for the events in `listboxEvents`. */
export function handleListboxEvent(context: RowsContext, memory: RowsMemory, event: Event): void {
  if (event.type === "focusin" || event.type === "focusout") {
    trackRowFocus(context, memory, event as FocusEvent);
    return;
  }
  const id = eventRowElement(context.root, event)?.dataset.value;
  const row = context.rows.find((candidate) => candidate.id === id);
  if (!row) return;
  const { type } = event;
  if (type === "keydown" && handleRowKey(context, memory, event as KeyboardEvent, row.id)) return;
  if (type === "click") {
    context.setFocused(row.id);
    findRowElement(context.root, row.id)?.focus();
    clickRow(context, memory, event as MouseEvent, row.id);
  } else if (type === "dblclick" || (event as KeyboardEvent).key === "Enter") {
    if (!row.selectable || !context.onOpen) return;
    event.preventDefault();
    context.onOpen(row.id);
  }
}

/** Options of `createListboxController`. */
export interface ListboxControllerOptions {
  /** Set to false to keep the letter keys for shortcuts of the page. */
  typeahead?: boolean;
  onValueChange?: (value: string[]) => void;
  /** Runs after Enter or a double click. */
  onOpen?: (id: string) => void;
}

/** Reads and changes a listbox. A change with it does not call the callbacks. */
export interface ListboxController extends Controller {
  getValue(): readonly string[];
  setValue(value: readonly string[]): void;
}

/** Adds selection and the keyboard to options with `role="option"` and `data-value`. */
export function createListboxController(
  root: HTMLElement,
  options: ListboxControllerOptions = {},
): ListboxController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const memory = createRowsMemory();
  const multiple = root.getAttribute("aria-multiselectable") === "true";
  const optionElements = () => queryAll<HTMLElement>(root, ".cf-listbox__option");
  const idOf = (option: HTMLElement) => option.dataset.value ?? option.textContent.trim();
  let value = optionElements()
    .filter((option) => option.getAttribute("aria-selected") === "true")
    .map(idOf);
  let focused: string | null = null;
  /** The markup does not show the state yet. */
  let changed = false;

  const context = (): RowsContext => ({
    root,
    rows: optionElements().map((option) => ({
      id: idOf(option),
      label: (option.querySelector(".cf-listbox__label") ?? option).textContent.trim(),
      selectable: option.getAttribute("aria-disabled") !== "true",
    })),
    value,
    multiple,
    typeahead: options.typeahead ?? true,
    setValue(next) {
      value = next;
      changed = true;
      options.onValueChange?.([...next]);
    },
    setFocused(id) {
      changed ||= id !== focused;
      focused = id;
    },
    onOpen: options.onOpen,
  });
  const render = () => {
    const stop = getRowTabStop(context().rows, focused, value)?.id;
    for (const option of optionElements()) {
      const id = idOf(option);
      attributes.set(option, "data-value", id);
      attributes.set(option, "aria-selected", String(value.includes(id)));
      attributes.set(option, "tabindex", id === stop ? "0" : "-1");
    }
  };
  /** Shows the new state. An update can change it again. */
  const update = () => {
    render();
    changed = false;
    updateRows(context(), memory);
    if (changed) render();
    changed = false;
  };

  const observer = new MutationObserver(update);
  observer.observe(root, { childList: true });
  cleanup.add(() => observer.disconnect());
  for (const type of listboxEvents) {
    cleanup.add(
      addListener(root, type, (event) => {
        if (event.defaultPrevented) return;
        handleListboxEvent(context(), memory, event);
        if (changed) update();
      }),
    );
  }
  update();

  return {
    getValue: () => [...value],
    setValue(next) {
      value = [...(multiple ? next : next.slice(0, 1))];
      update();
    },
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
