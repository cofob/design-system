import { addListener, createAttributeStore, createCleanup, ownerDocument, queryAll } from "./internal/dom.js";
import type { Controller, TableSortDirection } from "./types.js";

type SortKey = string | number | null;

function columnIndex(header: HTMLTableCellElement): number {
  let index = 0;
  let cell = header.previousElementSibling as HTMLTableCellElement | null;
  for (; cell; cell = cell.previousElementSibling as HTMLTableCellElement | null) index += cell.colSpan;
  return index;
}

function cellAt(row: HTMLTableRowElement, column: number): HTMLTableCellElement | undefined {
  let index = 0;
  return Array.from(row.cells).find((cell) => {
    index += cell.colSpan;
    return index > column;
  });
}

function sortKey(cell: HTMLTableCellElement | undefined, type: string | undefined): SortKey {
  const text = (cell?.dataset.sortValue ?? cell?.textContent ?? "").trim();
  if (text === "") return null;
  if (type !== "number" && type !== "date") return text;
  const value = type === "date" ? Date.parse(text) : Number(text);
  return Number.isNaN(value) ? null : value;
}

/** The order of text in the language of the page. An invalid `lang` must not stop the page. */
function createCollator(language: string): Intl.Collator {
  try {
    return new Intl.Collator(language, { numeric: true });
  } catch {
    return new Intl.Collator("en", { numeric: true });
  }
}

/**
 * Sorts the rows of a table in the page. The button in a sortable header has `data-cf-table-sort-button`, and
 * `data-sort-type="number"` or `"date"` when text order is wrong. A cell can give another value than its text
 * in `data-sort-value`. Cells without a value stay last in both directions.
 */
export function createTableSortController(table: HTMLTableElement): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const collator = createCollator(table.closest("[lang]")?.getAttribute("lang") || "en");
  const buttons = queryAll<HTMLButtonElement>(table, "[data-cf-table-sort-button]");
  let sorted = false;
  const originalRows = Array.from(table.tBodies, (body) => ({ body, rows: Array.from(body.rows) }));

  const compare = (left: SortKey, right: SortKey): number =>
    typeof left === "number" && typeof right === "number"
      ? left - right
      : collator.compare(String(left), String(right));

  // Moving a row blurs the focused element inside it.
  const reorder = (body: HTMLTableSectionElement, rows: readonly HTMLTableRowElement[]) => {
    const focused = ownerDocument(body).activeElement;
    body.append(...rows);
    if (focused && body.contains(focused)) (focused as HTMLElement).focus({ preventScroll: true });
  };

  const sort = (button: HTMLButtonElement) => {
    const header = button.closest<HTMLTableCellElement>("th");
    if (!header) return;
    const direction: TableSortDirection =
      header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const other of buttons) {
      const cell = other.closest("th");
      if (cell) attributes.set(cell, "aria-sort", cell === header ? direction : null);
    }
    const column = columnIndex(header);
    sorted = true;
    for (const body of Array.from(table.tBodies)) {
      const entries = Array.from(body.rows, (row) => ({
        row,
        key: sortKey(cellAt(row, column), button.dataset.sortType),
      }));
      entries.sort((left, right) => {
        if (left.key === null || right.key === null)
          return Number(left.key === null) - Number(right.key === null);
        return direction === "ascending" ? compare(left.key, right.key) : compare(right.key, left.key);
      });
      reorder(
        body,
        entries.map((entry) => entry.row),
      );
    }
  };

  for (const button of buttons) cleanup.add(addListener(button, "click", () => sort(button)));

  return {
    destroy() {
      cleanup.destroy();
      attributes.restore();
      if (!sorted) return;
      for (const { body, rows } of originalRows) {
        // Rows that came later stay after the first ones.
        const later = Array.from(body.rows).filter((row) => !rows.includes(row));
        reorder(body, [...rows.filter((row) => row.parentNode === body), ...later]);
      }
    },
  };
}
