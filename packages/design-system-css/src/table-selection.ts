import { addListener, createCleanup, onFormReset, ownerDocument, queryAll } from "./internal/dom.js";
import type { Controller } from "./types.js";

/**
 * Connects the header checkbox (`data-cf-table-select-all`) to the row checkboxes (`data-cf-table-select-row`)
 * and announces the number of selected rows. Disabled row checkboxes keep their state.
 */
export function createTableSelectionController(root: HTMLElement): Controller {
  const cleanup = createCleanup();
  const all = root.querySelector<HTMLInputElement>("input[data-cf-table-select-all]");
  const status = root.querySelector<HTMLElement>("[data-cf-table-selection-status]");
  const label = status?.dataset.label ?? "Rows selected";
  const allDisabled = all?.disabled ?? false;
  const rows = () => queryAll<HTMLInputElement>(root, "input[data-cf-table-select-row]");
  // The first count is part of the page. Only changes are announced.
  let changed = false;

  const sync = () => {
    const boxes = rows();
    const enabled = boxes.filter((box) => !box.disabled);
    const selected = enabled.filter((box) => box.checked).length;
    if (all) {
      all.checked = selected > 0 && selected === enabled.length;
      all.indeterminate = selected > 0 && selected < enabled.length;
      all.disabled = allDisabled || enabled.length === 0;
    }
    const text = `${label}: ${boxes.filter((box) => box.checked).length}`;
    if (changed && status && status.textContent !== text) status.textContent = text;
  };

  // Capture updates every checkbox before change listeners of the page read them.
  cleanup.add(
    addListener(
      root,
      "change",
      (event) => {
        const target = event.target as HTMLInputElement;
        if (target !== all && !target.matches("[data-cf-table-select-row]")) return;
        if (target === all) {
          for (const box of rows()) if (!box.disabled) box.checked = all.checked;
        }
        changed = true;
        sync();
      },
      true,
    ),
  );
  const control = all ?? rows()[0];
  if (control) {
    cleanup.add(
      onFormReset(control, () => {
        changed = true;
        sync();
      }),
    );
  }
  const Observer = ownerDocument(root).defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(sync);
    for (const body of queryAll(root, "tbody")) observer.observe(body, { childList: true });
    cleanup.add(() => observer.disconnect());
  }
  sync();

  return {
    destroy() {
      cleanup.destroy();
      if (all) {
        all.indeterminate = false;
        all.disabled = allDisabled;
      }
      if (status) status.textContent = "";
    },
  };
}
