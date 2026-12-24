import { addListener, createCleanup, isDisabled, queryAll } from "./dom.js";
import type { Controller } from "../types.js";

export const menuItemSelector =
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], .cf-menu__item';
export const menuSelector = '[role="menu"], [role="menubar"], .cf-menu';

/** The menu that has the element. For a menu, it is the menu itself. */
export function menuOf(root: HTMLElement, element: Element): HTMLElement {
  const menu = element.closest<HTMLElement>(menuSelector);
  return menu && root.contains(menu) ? menu : root;
}

/** Changes the state of a checkbox or radio item, then reports it with a `change` event on the item. */
function check(root: HTMLElement, item: HTMLElement): void {
  const role = item.getAttribute("role");
  const checked = item.getAttribute("aria-checked") === "true";
  if (role === "menuitemcheckbox") item.setAttribute("aria-checked", String(!checked));
  else if (role === "menuitemradio" && !checked) {
    const group = item.closest('[role="group"], [role="menu"]') ?? root;
    for (const radio of queryAll(group, '[role="menuitemradio"]'))
      radio.setAttribute("aria-checked", String(radio === item));
  } else return;
  item.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Tab stop and selection for the items of an HTML menu or menu bar. React and Svelte have their own. */
export function createMenuItems(root: HTMLElement, onClose: () => void): Controller {
  const cleanup = createCleanup();
  const originalTabIndices = new Map<HTMLElement, string | null>();

  const allItems = () => queryAll<HTMLElement>(root, menuItemSelector);
  /** Items of a submenu are never a tab stop, because Tab closes the menu. */
  const canBeTabStop = (item: HTMLElement) =>
    menuOf(root, item) === root && !isDisabled(item) && !item.hidden;
  const setTabStop = (item: HTMLElement | undefined) => {
    for (const candidate of allItems()) {
      if (!originalTabIndices.has(candidate))
        originalTabIndices.set(candidate, candidate.getAttribute("tabindex"));
      candidate.tabIndex = candidate === item ? 0 : -1;
    }
  };

  cleanup.add(
    addListener(root, "focusin", (event) => {
      const item = allItems().find((candidate) => candidate === event.target);
      if (item && canBeTabStop(item)) setTabStop(item);
    }),
  );
  cleanup.add(
    addListener(root, "click", (event) => {
      const item = (event.target as Element | null)?.closest(menuItemSelector);
      if (item && isDisabled(item)) event.preventDefault();
      else if (item instanceof HTMLElement && item.getAttribute("aria-haspopup") !== "menu") {
        if (canBeTabStop(item)) setTabStop(item);
        check(root, item);
        if (item.getAttribute("data-cf-menu-keep-open") !== "true") onClose();
      }
    }),
  );
  const items = allItems().filter(canBeTabStop);
  setTabStop(items.find((item) => item.getAttribute("tabindex") === "0") ?? items[0]);

  return {
    destroy() {
      cleanup.destroy();
      for (const [item, tabIndex] of originalTabIndices) {
        if (tabIndex === null) item.removeAttribute("tabindex");
        else item.setAttribute("tabindex", tabIndex);
      }
    },
  };
}
