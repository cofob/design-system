import {
  addListener,
  createAttributeStore,
  createCleanup,
  discoverControls,
  normalizeElements,
} from "./internal/dom.js";
import { createMenuItems } from "./internal/menu-items.js";
import { createMenuNavigation } from "./menu-navigation.js";
import { createPopoverController } from "./popover.js";
import type { Controller } from "./types.js";

export interface MenuControllerOptions {
  trigger?: Element | null;
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface MenuController extends Controller {
  open(focus?: "first" | "last" | false): void;
  close(): void;
  toggle(force?: boolean): void;
  isOpen(): boolean;
}

export function createMenuController(menu: HTMLElement, options: MenuControllerOptions = {}): MenuController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const triggers = options.trigger
    ? normalizeElements(options.trigger)
    : discoverControls(menu, "data-cf-menu-trigger");
  const close = () => popover.close();
  const navigation = createMenuNavigation(menu, { onClose: close });
  const popover = createPopoverController(menu, {
    triggers,
    ...(options.initialOpen === undefined ? {} : { initialOpen: options.initialOpen }),
    onOpenChange(open) {
      if (!open) navigation.closeSubmenus();
      options.onOpenChange?.(open);
    },
  });

  const open = (focus: "first" | "last" | false = "first") => {
    popover.open();
    if (focus !== false) queueMicrotask(() => navigation.focusItem(focus));
  };

  cleanup.add(
    addListener(menu, "keydown", (event) => {
      navigation.handleKey(event as KeyboardEvent);
    }),
  );
  const items = createMenuItems(menu, close);
  cleanup.add(() => items.destroy());

  for (const trigger of triggers) {
    attributes.remember(trigger, "aria-haspopup");
    if (!trigger.hasAttribute("aria-haspopup")) trigger.setAttribute("aria-haspopup", "menu");
    cleanup.add(
      addListener(trigger, "click", () => {
        if (popover.isOpen()) queueMicrotask(() => navigation.focusItem("first"));
      }),
    );
    cleanup.add(
      addListener(trigger, "keydown", (event) => {
        const keyboardEvent = event as KeyboardEvent;
        if (keyboardEvent.key === "ArrowDown") {
          keyboardEvent.preventDefault();
          open("first");
        } else if (keyboardEvent.key === "ArrowUp") {
          keyboardEvent.preventDefault();
          open("last");
        }
      }),
    );
  }

  return {
    open,
    close,
    toggle(force) {
      if (force ?? !popover.isOpen()) open(false);
      else close();
    },
    isOpen: popover.isOpen,
    destroy() {
      navigation.destroy();
      cleanup.destroy();
      popover.destroy();
      attributes.restore();
    },
  };
}
