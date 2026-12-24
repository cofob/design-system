import {
  addListener,
  createAttributeStore,
  createCleanup,
  firstFocusable,
  ownerDocument,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

/** Makes an element a tab stop while its content overflows and has no other tab stop. */
export function createScrollFocusController(element: HTMLElement): Controller {
  const attributes = createAttributeStore();
  const cleanup = createCleanup();
  const update = () => {
    if (element.scrollHeight > element.clientHeight && !firstFocusable(element))
      attributes.set(element, "tabindex", "0");
    else attributes.restore();
  };
  const Observer = ownerDocument(element).defaultView?.ResizeObserver;
  if (Observer) {
    const observer = new Observer(update);
    observer.observe(element);
    cleanup.add(() => observer.disconnect());
  }
  // Covers content that changes while the size of the element stays the same.
  cleanup.add(addListener(element, "scroll", update, { passive: true }));
  update();
  return {
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
