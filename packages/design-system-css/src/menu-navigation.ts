import {
  addListener,
  createAttributeStore,
  createCleanup,
  eventElement,
  isDisabled,
  isRtl,
  ownerDocument,
  queryAll,
  rootOf,
} from "./internal/dom.js";
import {
  menuItemSelector as itemSelector,
  menuOf as closestMenu,
  menuSelector,
} from "./internal/menu-items.js";
import { placeMenu } from "./internal/placement.js";
import { findTypeaheadMatch } from "./internal/typeahead.js";
import type { Controller } from "./types.js";

export interface MenuNavigationOptions {
  /** Closes the menu after Escape or Tab, and returns the focus. A menu bar has none, because it stays open. */
  onClose?: (event: KeyboardEvent) => void;
}

export interface MenuNavigation extends Controller {
  /** Handles a key press in the menu or in one of its submenus. */
  handleKey(event: KeyboardEvent): void;
  /** Focuses the first or last item of the menu, or the menu itself if all items are disabled. */
  focusItem(position: "first" | "last"): void;
  /** Closes the open submenus. The focus moves from them to the item that opened them. */
  closeSubmenus(): void;
}

interface OpenSubmenu {
  item: HTMLElement;
  menu: HTMLElement;
  /** Position of the item, to find out whether it moved. */
  left: number;
  top: number;
}

/** Time until a submenu opens under a pointer that rests on its item. */
const HOVER_DELAY_MS = 100;
/** Time in which the pointer can cross other items on its way to the submenu. */
const CROSSING_MS = 300;
const CROSSING_TOLERANCE = 4;

const moved = ({ item, left, top }: OpenSubmenu) => {
  const box = item.getBoundingClientRect();
  return box.left !== left || box.top !== top;
};

/**
 * Keyboard, typeahead, and submenus of a menu or a menu bar. A submenu is a menu directly after its item, and the
 * item has `aria-haspopup="menu"`. The controllers, React, and Svelte share this code.
 */
export function createMenuNavigation(root: HTMLElement, options: MenuNavigationOptions = {}): MenuNavigation {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(root);
  const isBar = root.getAttribute("role") === "menubar";
  /** The open submenus, from the root to the last level. */
  const opened: OpenSubmenu[] = [];
  let typeahead = "";
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let hoverItem: HTMLElement | null = null;
  /** The item whose submenu the pointer opened without a click. */
  let openedByHover: HTMLElement | null = null;
  /** Last position of the pointer before it moved to the submenu. */
  let origin = { x: 0, y: 0 };

  const activeElement = () => rootOf(root).activeElement as HTMLElement | null;
  const menuOf = (element: Element) => closestMenu(root, element);
  const itemsOf = (menu: HTMLElement) =>
    queryAll<HTMLElement>(menu, itemSelector).filter(
      (item) => menuOf(item) === menu && !isDisabled(item) && !item.hidden,
    );
  const submenuOf = (item: Element | null | undefined): HTMLElement | null => {
    const menu = item?.nextElementSibling;
    return item?.getAttribute("aria-haspopup") === "menu" && menu?.matches(menuSelector)
      ? (menu as HTMLElement)
      : null;
  };
  /** Number of open submenus up to this menu. */
  const levelOf = (menu: HTMLElement) => opened.findIndex((entry) => entry.menu === menu) + 1;

  const focusFrom = (menu: HTMLElement, index: number) => {
    const items = itemsOf(menu);
    (items[(index + items.length) % items.length] ?? menu).focus();
  };

  const stopHover = () => {
    clearTimeout(hoverTimer);
    hoverItem = null;
  };
  /** Closes the submenus below a level. */
  const closeTo = (level: number) => {
    stopHover();
    while (opened.length > level) {
      const { item, menu } = opened.pop()!;
      if (menu.contains(activeElement())) item.focus({ preventScroll: true });
      if (openedByHover === item) openedByHover = null;
      try {
        menu.hidePopover?.();
      } catch {
        // The browser closed it already.
      }
      menu.removeAttribute("data-cf-fallback-open");
      menu.dataset.state = "closed";
      item.setAttribute("aria-expanded", "false");
    }
  };
  const openSubmenu = (item: HTMLElement, focus: "first" | "last" | false): boolean => {
    const menu = submenuOf(item);
    if (!menu || isDisabled(item)) return false;
    if (levelOf(menu) === 0) {
      const parent = menuOf(item);
      closeTo(levelOf(parent));
      attributes.remember(item, "aria-expanded");
      attributes.remember(menu, "data-state", "data-cf-fallback-open", "popover", "style", "tabindex");
      if (!menu.hasAttribute("popover")) menu.setAttribute("popover", "manual");
      // A press on a part without an item keeps the focus in the menu.
      menu.tabIndex = -1;
      if (typeof menu.showPopover === "function") menu.showPopover();
      else menu.setAttribute("data-cf-fallback-open", "true");
      menu.dataset.state = "open";
      item.setAttribute("aria-expanded", "true");
      const { left, top } = item.getBoundingClientRect();
      opened.push({ item, menu, left, top });
      placeMenu(
        menu,
        parent === root && isBar
          ? { side: "below", element: item }
          : { side: "beside", element: item, menu: parent },
      );
    }
    if (focus) focusFrom(menu, focus === "first" ? 0 : -1);
    return true;
  };

  /** Moves between the items of a menu bar. While a menu is open, it opens the next one. */
  const moveInBar = (offset: number) => {
    const items = itemsOf(root);
    const isOpen = opened.length > 0;
    const current = items.indexOf(opened[0]?.item ?? activeElement()!);
    const next = items[(current + offset + items.length) % items.length];
    closeTo(0);
    next?.focus();
    if (next && isOpen) openSubmenu(next, "first");
  };

  const findItem = (event: KeyboardEvent, menu: HTMLElement) => {
    if (event.key.length !== 1 || (event.key === " " && !typeahead)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === " ") event.preventDefault();
    typeahead += event.key;
    clearTimeout(typeaheadTimer);
    typeaheadTimer = setTimeout(() => {
      typeahead = "";
    }, 500);
    const items = itemsOf(menu);
    const labels = items.map((item) => (item.querySelector(".cf-menu__label") ?? item).textContent ?? "");
    const match = items[findTypeaheadMatch(labels, typeahead, items.indexOf(activeElement()!))];
    if (!match) return;
    // Shortcuts of the page do not get this key.
    event.preventDefault();
    match.focus();
  };

  const handleKey = (event: KeyboardEvent) => {
    const active = activeElement();
    const inside = active !== null && root.contains(active);
    const menu = inside ? menuOf(active) : root;
    const level = levelOf(menu);
    const index = inside ? itemsOf(menu).indexOf(active) : -1;
    const [forward, backward] = isRtl(menu) ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    const inBar = isBar && level === 0;

    const actions: Record<string, (() => void) | false | undefined> = {
      Home: () => focusFrom(menu, 0),
      End: () => focusFrom(menu, -1),
      ...(inBar
        ? {
            [forward!]: () => moveInBar(1),
            [backward!]: () => moveInBar(-1),
            ArrowDown: submenuOf(active) !== null && (() => openSubmenu(active!, "first")),
            ArrowUp: submenuOf(active) !== null && (() => openSubmenu(active!, "last")),
            Escape: opened.length > 0 && (() => closeTo(0)),
          }
        : {
            ArrowDown: () => focusFrom(menu, index + 1),
            ArrowUp: () => focusFrom(menu, index < 0 ? -1 : index - 1),
            [forward!]:
              submenuOf(active) !== null
                ? () => openSubmenu(active!, "first")
                : isBar && (() => moveInBar(1)),
            [backward!]:
              level > 1 || (level === 1 && !isBar)
                ? () => closeTo(level - 1)
                : isBar && (() => moveInBar(-1)),
            Escape: () => (level > 0 ? closeTo(level - 1) : options.onClose?.(event)),
          }),
    };
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    } else if (event.key === "Tab") {
      // The focus returns first, so Tab continues from there.
      closeTo(0);
      options.onClose?.(event);
    } else findItem(event, menu);
  };

  cleanup.add(
    addListener(root, "click", (event) => {
      const item = eventElement(event)?.closest<HTMLElement>(itemSelector);
      const submenu = submenuOf(item);
      if (!item || !submenu || isDisabled(item)) return;
      event.preventDefault();
      // The first click after the pointer opened the submenu keeps it open.
      if (levelOf(submenu) > 0 && openedByHover !== item) {
        closeTo(levelOf(submenu) - 1);
        item.focus();
        return;
      }
      openedByHover = null;
      // Some browsers do not focus a clicked button.
      item.focus();
      openSubmenu(item, isBar || (event as MouseEvent).detail === 0 ? "first" : false);
    }),
  );

  /** Whether the pointer moves from the item to its submenu, so that other items on the way do not close it. */
  const movesTo = (menu: HTMLElement, { clientX, clientY }: MouseEvent): boolean => {
    const box = menu.getBoundingClientRect();
    const edge = box.left >= origin.x ? box.left : box.right;
    const progress = (clientX - origin.x) / (edge - origin.x);
    return (
      progress > 0 &&
      progress <= 1 &&
      clientY >= origin.y + (box.top - origin.y) * progress - CROSSING_TOLERANCE &&
      clientY <= origin.y + (box.bottom - origin.y) * progress + CROSSING_TOLERANCE
    );
  };
  cleanup.add(
    addListener(root, "pointermove", (event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "touch") return;
      const target = eventElement(event)!;
      const item = target.closest<HTMLElement>(itemSelector);
      const level = levelOf(menuOf(target));
      if (!item || isDisabled(item)) {
        // The pointer has arrived in a submenu.
        if (level > 0) stopHover();
        return;
      }
      const current = opened[level];
      if (isBar && level === 0) {
        // The pointer changes the menu of a bar only while one is open.
        if (current && current.item !== item && openSubmenu(item, "first")) openedByHover = item;
        return;
      }
      if (current?.item === item) {
        origin = { x: pointer.clientX, y: pointer.clientY };
        stopHover();
        return;
      }
      const crossing = current !== undefined && movesTo(current.menu, pointer);
      if (!crossing) origin = { x: pointer.clientX, y: pointer.clientY };
      if (!crossing && hoverItem === item) return;
      const enter = () => {
        closeTo(level);
        if (!submenuOf(item)) return;
        hoverItem = item;
        hoverTimer = setTimeout(() => {
          // The arrow keys continue from the item under the pointer.
          item.focus({ preventScroll: true });
          openSubmenu(item, false);
          openedByHover = item;
        }, HOVER_DELAY_MS);
      };
      stopHover();
      if (crossing) hoverTimer = setTimeout(enter, CROSSING_MS);
      else enter();
    }),
  );
  cleanup.add(addListener(root, "pointerleave", stopHover));

  // A menu next to an item that moved away is wrong. Other parts of the page can scroll.
  const closeMoved = () => {
    const index = opened.findIndex(moved);
    if (index >= 0) closeTo(index);
  };
  cleanup.add(addListener(document, "scroll", closeMoved, true));
  const window = document.defaultView;
  if (window) cleanup.add(addListener(window, "resize", () => closeTo(0)));

  return {
    handleKey,
    focusItem: (position) => focusFrom(root, position === "first" ? 0 : -1),
    closeSubmenus: () => closeTo(0),
    destroy() {
      closeTo(0);
      clearTimeout(typeaheadTimer);
      cleanup.destroy();
      attributes.restore();
    },
  };
}
