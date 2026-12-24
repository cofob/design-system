import {
  addListener,
  createAttributeStore,
  createCleanup,
  discoverControls,
  eventElement,
  firstFocusable,
  focusElement,
  focusOutside,
  normalizeElements,
  ownerDocument,
  ownsFocus,
  queryAll,
  restoreFocus,
} from "./internal/dom.js";
import { createScrollFocusController } from "./scroll-focus.js";
import type { Controller } from "./types.js";

export interface DialogControllerOptions {
  triggers?: Element | Iterable<Element> | null;
  closeOnBackdrop?: boolean;
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface DialogController extends Controller {
  open(): void;
  close(returnValue?: string): void;
  toggle(force?: boolean): void;
  isOpen(): boolean;
}

export function createDialogController(
  dialog: HTMLDialogElement,
  options: DialogControllerOptions = {},
): DialogController {
  const cleanup = createCleanup();
  const document = ownerDocument(dialog);
  const triggers = options.triggers
    ? normalizeElements(options.triggers)
    : discoverControls(dialog, "data-cf-dialog-trigger");
  let previousFocus: Element | null = null;
  let destroyed = false;
  let focusRestoreQueued = false;
  let pressStartedInside = false;
  const attributes = createAttributeStore();

  const isOpen = () => dialog.open || dialog.hasAttribute("open");
  const isNativeModal = () => {
    try {
      return dialog.matches(":modal");
    } catch {
      return false;
    }
  };
  const ownsControl = (element: Element | null | undefined) => element?.closest("dialog") === dialog;
  let openState = isOpen();
  const sync = (open: boolean, notify = true): boolean => {
    const changed = openState !== open;
    openState = open;
    dialog.dataset.state = open ? "open" : "closed";
    for (const trigger of triggers) trigger.setAttribute("aria-expanded", String(open));
    if (changed && notify) options.onOpenChange?.(open);
    return changed;
  };
  const queueFocusRestore = () => {
    if (focusRestoreQueued || !previousFocus) return;
    focusRestoreQueued = true;
    queueMicrotask(() => {
      focusRestoreQueued = false;
      // A late close event must not take focus from something that the user has opened since.
      if (ownsFocus(dialog)) restoreFocus(previousFocus);
    });
  };

  const open = (trigger?: Element) => {
    if (destroyed || isOpen()) return;
    // The platform closed the dialog, for example on Escape, but its close event has not arrived yet.
    sync(false);
    previousFocus = focusOutside(dialog) ?? trigger ?? null;
    try {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } catch {
      dialog.setAttribute("open", "");
    }
    sync(true);
    queueMicrotask(() => {
      // showModal() already honours autofocus; only the attribute fallback needs help.
      if (!destroyed && isOpen() && !dialog.contains(document.activeElement))
        focusElement(firstFocusable(dialog) ?? dialog);
    });
  };

  const close = (returnValue = "") => {
    if (destroyed || !isOpen()) return;
    try {
      if (typeof dialog.close === "function") dialog.close(returnValue);
      else dialog.removeAttribute("open");
    } catch {
      dialog.removeAttribute("open");
    }
    if (sync(false)) queueFocusRestore();
  };

  for (const trigger of triggers) {
    attributes.remember(trigger, "aria-controls", "aria-expanded");
    if (!trigger.hasAttribute("aria-controls") && dialog.id) trigger.setAttribute("aria-controls", dialog.id);
    cleanup.add(addListener(trigger, "click", () => open(trigger)));
  }

  for (const closeButton of queryAll(dialog, "[data-cf-dialog-close]").filter(ownsControl)) {
    cleanup.add(
      addListener(closeButton, "click", () => close(closeButton.getAttribute("data-cf-dialog-close") ?? "")),
    );
  }

  // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
  cleanup.add(
    addListener(dialog, "pointerdown", (event) => {
      pressStartedInside = event.target !== dialog;
    }),
  );
  cleanup.add(
    addListener(dialog, "click", (event) => {
      if ((options.closeOnBackdrop ?? true) && event.target === dialog && !pressStartedInside) close();
      pressStartedInside = false;
    }),
  );
  cleanup.add(
    addListener(dialog, "close", () => {
      // The event is late, so the dialog can already be open again.
      if (!isOpen() && sync(false)) queueFocusRestore();
    }),
  );
  cleanup.add(
    addListener(dialog, "keydown", (event) => {
      // The platform closes a modal dialog itself, and lets a cancel listener refuse.
      if (event.defaultPrevented || isNativeModal()) return;
      if ((event as KeyboardEvent).key === "Escape" && isOpen()) close();
    }),
  );
  cleanup.add(
    addListener(document, "click", (event) => {
      const closeButton = eventElement(event)?.closest("[data-cf-dialog-close]");
      if (ownsControl(closeButton)) close(closeButton?.getAttribute("data-cf-dialog-close") ?? "");
    }),
  );

  const body = queryAll<HTMLElement>(dialog, ".cf-dialog__body").find(ownsControl);
  if (body) {
    const scrollFocus = createScrollFocusController(body);
    cleanup.add(() => scrollFocus.destroy());
  }

  sync(isOpen(), false);
  if (options.initialOpen && !isOpen()) open();

  return {
    open: () => open(),
    close,
    toggle(force) {
      const nextOpen = force ?? !isOpen();
      if (nextOpen) open();
      else close();
    },
    isOpen,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cleanup.destroy();
      attributes.restore();
    },
  };
}
