import { addListener, createCleanup, eventHits, ownerDocument } from "./internal/dom.js";
import { createMenuItems } from "./internal/menu-items.js";
import { createMenuNavigation } from "./menu-navigation.js";
import type { Controller } from "./types.js";

export interface MenuBarControllerOptions {
  /** React and Svelte set this, because they handle the keys and the clicks on the items. */
  managed?: boolean;
}

export interface MenuBarController extends Controller {
  /** Closes the open menu. The focus returns to its item in the bar. */
  close(): void;
  handleKey(event: KeyboardEvent): void;
}

/** Menus next to each other in an element with the role `menubar`. */
export function createMenuBarController(
  bar: HTMLElement,
  options: MenuBarControllerOptions = {},
): MenuBarController {
  const cleanup = createCleanup();
  const navigation = createMenuNavigation(bar);
  const close = () => navigation.closeSubmenus();
  cleanup.add(
    addListener(ownerDocument(bar), "pointerdown", (event) => {
      if (!eventHits(event, bar)) close();
    }),
  );
  cleanup.add(
    addListener(bar, "focusout", (event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      if (next && !bar.contains(next)) close();
    }),
  );
  if (!options.managed) {
    cleanup.add(addListener(bar, "keydown", (event) => navigation.handleKey(event as KeyboardEvent)));
    const items = createMenuItems(bar, close);
    cleanup.add(() => items.destroy());
  }
  return {
    close,
    handleKey: navigation.handleKey,
    destroy() {
      navigation.destroy();
      cleanup.destroy();
    },
  };
}
