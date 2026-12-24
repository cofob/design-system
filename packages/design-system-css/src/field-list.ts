import {
  addListener,
  createAttributeStore,
  createCleanup,
  eventElement,
  firstFocusable,
  onFormReset,
  ownerDocument,
  queryAll,
} from "./internal/dom.js";
import { createStatus, readLabels } from "./internal/chips.js";
import type { Controller, FieldListLabels } from "./types.js";

/** The texts of a field list in English. */
export const fieldListLabels: FieldListLabels = {
  item: (position) => `Row ${position}`,
  remove: (label) => `Remove ${label}`,
  removed: (label) => `Removed ${label}`,
};

/** A change of the rows by a person, until the page shows it. */
export interface FieldListChange {
  type: "add" | "remove";
  index: number;
  /** Number of rows after the change. */
  count: number;
}

const rowsOf = (root: HTMLElement) =>
  queryAll<HTMLElement>(root, ".cf-field-list__row").filter((row) => row.closest(".cf-field-list") === root);
const addButtonOf = (root: HTMLElement) =>
  queryAll<HTMLButtonElement>(root, ".cf-field-list__add").find(
    (button) => button.closest(".cf-field-list") === root,
  );
const removeButtonOf = (row: HTMLElement) =>
  row.querySelector<HTMLButtonElement>(":scope > .cf-field-list__remove");

/**
 * Moves the focus after a change: to the first field of a new row, or to the next remove button. Returns false while
 * the page does not show the change yet.
 */
export function focusFieldList(root: HTMLElement, change: FieldListChange): boolean {
  const rows = rowsOf(root);
  if (rows.length !== change.count) return false;
  const row = rows[Math.min(change.index, rows.length - 1)];
  const fields = row?.querySelector<HTMLElement>(":scope > .cf-field-list__fields");
  const target =
    change.type === "add" ? fields && firstFocusable(fields) : row ? removeButtonOf(row) : addButtonOf(root);
  target?.focus();
  return true;
}

/** Options of `createFieldListController`. */
export interface FieldListControllerOptions {
  /** Runs after a row was added. Start the controllers of its fields here. */
  onAdd?: (row: HTMLElement) => void;
  /** Runs after a row was removed. */
  onRemove?: (row: HTMLElement) => void;
}

/**
 * Adds and removes the `.cf-field-list__row` elements of a field list. A `template` in the list is the new row.
 * `{index}` in a `name` is the position of the row and follows it. In other attributes it is a number that no other
 * row has.
 */
export function createFieldListController(
  root: HTMLElement,
  options: FieldListControllerOptions = {},
): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const list = root.querySelector<HTMLElement>(".cf-field-list__rows");
  const template = root.querySelector("template");
  const button = addButtonOf(root);
  if (!list || !template || !button)
    throw new Error("FieldList requires rows, a template, and an add button.");
  const labels = readLabels(root, fieldListLabels);
  const status = createStatus(root, "data-cf-field-list-status");
  const max = Number(root.dataset.max ?? Infinity);
  const initial = rowsOf(root);
  let created = initial.length;

  // A name such as links.{index}.label also finds the controls of the rows in the markup.
  const names = queryAll(template.content, "[name*='{index}']").map((control) => {
    const pattern = control.getAttribute("name")!;
    const parts = pattern.split("{index}").map((part) => part.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return { pattern, test: new RegExp(`^${parts.join("\\d+")}$`) };
  });
  const render = () => {
    const rows = rowsOf(root);
    rows.forEach((row, index) => {
      const label = labels.item(index + 1);
      attributes.set(row, "role", "group");
      attributes.set(row, "aria-label", label);
      const remove = removeButtonOf(row);
      if (remove) attributes.set(remove, "aria-label", labels.remove(label));
      for (const control of queryAll(row, "[name]")) {
        const name = control.getAttribute("name")!;
        const found = names.find(({ test }) => test.test(name));
        if (found) attributes.set(control, "name", found.pattern.replaceAll("{index}", String(index)));
      }
    });
    attributes.set(button, "disabled", rows.length >= max ? "" : null);
  };
  const createRow = () => {
    const row = ownerDocument(root).importNode(template.content, true).firstElementChild as HTMLElement;
    for (const element of [row, ...queryAll(row, "*")])
      for (const { name, value } of Array.from(element.attributes))
        if (value.includes("{index}"))
          element.setAttribute(name, value.replaceAll("{index}", String(created)));
    created += 1;
    return row;
  };

  cleanup.add(
    addListener(root, "click", (event) => {
      const target = eventElement(event);
      if (event.defaultPrevented || target?.closest(".cf-field-list") !== root) return;
      const rows = rowsOf(root);
      if (target.closest(".cf-field-list__add") && rows.length < max) {
        const row = createRow();
        list.append(row);
        status.say("");
        render();
        options.onAdd?.(row);
        focusFieldList(root, { type: "add", index: rows.length, count: rows.length + 1 });
      }
      const row = target.closest(".cf-field-list__remove")?.closest<HTMLElement>(".cf-field-list__row");
      if (!row) return;
      const index = rows.indexOf(row);
      row.remove();
      status.say(labels.removed(labels.item(index + 1)));
      render();
      options.onRemove?.(row);
      focusFieldList(root, { type: "remove", index, count: rows.length - 1 });
    }),
  );
  cleanup.add(addListener(root, "keydown", keepRows));
  // A fieldset belongs to a form as an input does.
  cleanup.add(
    onFormReset(root as HTMLInputElement, () => {
      const shown = rowsOf(root);
      for (const row of shown) if (!initial.includes(row)) row.remove();
      list.append(...initial);
      // The browser did not reset the rows that were not in the form.
      for (const row of initial) if (!shown.includes(row)) resetControls(row);
      status.say("");
      render();
    }),
  );
  render();

  return {
    destroy() {
      cleanup.destroy();
      status.destroy();
      attributes.restore();
    },
  };
}

function resetControls(row: HTMLElement): void {
  for (const control of row.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input, textarea, select",
  )) {
    if (control.localName === "select") {
      const { options } = control as HTMLSelectElement;
      for (const option of options) option.selected = option.defaultSelected;
      if (!(control as HTMLSelectElement).multiple && !Array.from(options).some((option) => option.selected))
        (control as HTMLSelectElement).selectedIndex = 0;
      continue;
    }
    const input = control as HTMLInputElement;
    if (input.type === "checkbox" || input.type === "radio") input.checked = input.defaultChecked;
    else if (input.type === "file") input.value = "";
    else input.value = input.defaultValue;
  }
}

/** A key that stays down must not remove one row after the other. */
export function keepRows(event: Event): void {
  if ((event as KeyboardEvent).repeat && eventElement(event)?.closest(".cf-field-list__remove"))
    event.preventDefault();
}
