import {
  addListener,
  createAttributeStore,
  createCleanup,
  discoverControls,
  focusOutside,
  isRtl,
  normalizeElements,
  ownerDocument,
  ownsFocus,
  restoreFocus,
} from "./internal/dom.js";
import { createMenuItems } from "./internal/menu-items.js";
import { placeMenu } from "./internal/placement.js";
import { textFieldSelector } from "./internal/text-field.js";
import { createMenuNavigation } from "./menu-navigation.js";
import { createPopoverController } from "./popover.js";
import type { Controller } from "./types.js";

/** A point in the window, as `clientX` and `clientY` of an event. */
export interface MenuPosition {
  x: number;
  y: number;
}

export interface ContextMenuControllerOptions {
  /** Areas that open the menu. The default is every element with `data-cf-context-menu-trigger`. */
  triggers?: Element | Iterable<Element> | null;
  /** Called with the position when the menu opens, and with null when it closes. */
  onPositionChange?: (position: MenuPosition | null) => void;
  /** React and Svelte set this, because they handle the keys and the clicks on the items. */
  managed?: boolean;
}

export interface ContextMenuController extends Controller {
  open(position: MenuPosition): void;
  close(): void;
  isOpen(): boolean;
  handleKey(event: KeyboardEvent): void;
}

/** A higher element is an area, such as a canvas, and not a row. */
const LARGE_ELEMENT = 160;

function isFromKeyboard(event: MouseEvent): boolean {
  const { pointerType, mozInputSource } = event as MouseEvent & {
    pointerType?: string;
    mozInputSource?: number;
  };
  // Chromium reports a mouse without a button. Older versions of Firefox have only their own property.
  return event.button === -1 || (pointerType === undefined ? mozInputSource === 6 : pointerType === "");
}

/**
 * Position for the menu of a `contextmenu` event: at the pointer, or at the focused element after the menu key and
 * Shift+F10. It is null in a text field, which keeps the menu of the browser.
 */
export function getContextMenuPosition(event: MouseEvent): MenuPosition | null {
  const target = event.target as Element;
  if (target.closest(textFieldSelector)) return null;
  const { clientX: x, clientY: y } = event;
  if (!isFromKeyboard(event)) return { x, y };
  const { left, right, top, bottom, height } = target.getBoundingClientRect();
  if (height > LARGE_ELEMENT) return { x: (left + right) / 2, y: (top + bottom) / 2 };
  return { x: isRtl(target) ? right : left, y: bottom };
}

/** Opens a menu at the pointer, or at a position from code. */
export function createContextMenuController(
  menu: HTMLElement,
  options: ContextMenuControllerOptions = {},
): ContextMenuController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(menu);
  const window = document.defaultView;
  let destroyed = false;
  let origin: Element | null = null;
  /** What is under the menu, to find out whether it scrolls away. */
  let area: { element: Element; left: number; top: number } | null = null;

  attributes.remember(menu, "data-state", "popover", "style", "tabindex");
  // The press that opens the menu would close a popover of the type auto.
  menu.setAttribute("popover", "manual");
  menu.tabIndex = -1;

  const close = () => {
    if (!popover.isOpen()) return;
    // Synchronous, so that a dialog that the item opens also returns the focus to this element.
    if (ownsFocus(menu)) restoreFocus(origin);
    popover.close();
  };
  const navigation = createMenuNavigation(menu, { onClose: close });
  const popover = createPopoverController(menu, {
    triggers: [],
    onOpenChange(open) {
      if (open) return;
      navigation.closeSubmenus();
      if (!destroyed) options.onPositionChange?.(null);
    },
  });
  const open = (position: MenuPosition) => {
    if (popover.isOpen()) navigation.closeSubmenus();
    else {
      origin = focusOutside(menu);
      const element = document.elementFromPoint?.(position.x, position.y);
      const box = element?.getBoundingClientRect();
      area = element && box ? { element, left: box.left, top: box.top } : null;
      popover.open();
    }
    placeMenu(menu, { side: "point", ...position });
    navigation.focusItem("first");
  };

  cleanup.add(
    addListener(
      document,
      "scroll",
      () => {
        if (!popover.isOpen()) return;
        const box = area?.element.getBoundingClientRect();
        if (box?.left !== area?.left || box?.top !== area?.top) close();
      },
      true,
    ),
  );
  if (window) cleanup.add(addListener(window, "resize", close));
  cleanup.add(addListener(menu, "contextmenu", (event) => event.preventDefault()));

  const triggers = options.managed
    ? []
    : options.triggers
      ? normalizeElements(options.triggers)
      : discoverControls(menu, "data-cf-context-menu-trigger");
  for (const trigger of triggers)
    cleanup.add(
      addListener(trigger, "contextmenu", (event) => {
        if (event.defaultPrevented) return;
        const position = getContextMenuPosition(event as MouseEvent);
        if (!position) return;
        event.preventDefault();
        open(position);
        options.onPositionChange?.(position);
      }),
    );
  if (!options.managed) {
    cleanup.add(addListener(menu, "keydown", (event) => navigation.handleKey(event as KeyboardEvent)));
    const items = createMenuItems(menu, close);
    cleanup.add(() => items.destroy());
  }

  return {
    open,
    close,
    isOpen: popover.isOpen,
    handleKey: navigation.handleKey,
    destroy() {
      destroyed = true;
      close();
      navigation.destroy();
      cleanup.destroy();
      popover.destroy();
      attributes.restore();
    },
  };
}
