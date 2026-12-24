import { createCleanup, ownerDocument } from "./internal/dom.js";
import type { Controller } from "./types.js";

/** Makes the items of a status bar inert while they have no space, so that the focus does not go to them. */
export function createStatusBarController(root: HTMLElement): Controller {
  const cleanup = createCleanup();
  const view = ownerDocument(root).defaultView;
  const groups = Array.from(root.children);
  const hidden = new Set<Element>();
  const update = () => {
    for (const group of groups) {
      const { top, bottom } = group.getBoundingClientRect();
      for (const item of group.children) {
        // An item without space is on the next line, below the edge of its group.
        if (bottom > top && item.getBoundingClientRect().top >= bottom - 1) {
          if (item.hasAttribute("inert")) continue;
          item.setAttribute("inert", "");
          hidden.add(item);
        } else if (hidden.delete(item)) item.removeAttribute("inert");
      }
    }
  };
  if (view?.ResizeObserver && view.MutationObserver) {
    const sizes = new view.ResizeObserver(update);
    const observe = () => {
      sizes.disconnect();
      for (const group of groups) for (const element of [group, ...group.children]) sizes.observe(element);
    };
    const items = new view.MutationObserver(observe);
    for (const group of groups) items.observe(group, { childList: true });
    observe();
    cleanup.add(() => {
      sizes.disconnect();
      items.disconnect();
    });
  }
  return {
    destroy() {
      cleanup.destroy();
      for (const item of hidden) item.removeAttribute("inert");
      hidden.clear();
    },
  };
}
