import { createAttributeStore, ownerDocument, queryAll, rootOf } from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface ToastLayer extends Controller {
  /** Shows or hides the viewport. Call it after toasts are added or removed. */
  update(): void;
}

const OFFSET = "--cf-toast-offset";

function openModals(root: ParentNode): HTMLDialogElement[] {
  try {
    return queryAll<HTMLDialogElement>(root, "dialog:modal");
  } catch {
    return [];
  }
}

/**
 * Keeps a toast viewport in the top layer. A modal dialog makes everything outside it inert, top layer
 * included, so while one is open the host moves into it. The host is the element that moves: the viewport,
 * or a wrapper of it.
 */
export function createToastLayer(viewport: HTMLElement, host: HTMLElement = viewport): ToastLayer {
  const document = ownerDocument(viewport);
  const root = rootOf(host);
  const canShow = typeof viewport.showPopover === "function";
  const attributes = createAttributeStore();
  if (canShow) attributes.set(viewport, "popover", "manual");
  /** Marks the original place of the host while the host is in a dialog. */
  const home = document.createComment("");
  let modals: HTMLDialogElement[] = [];
  let destroyed = false;

  const goHome = () => {
    if (home.parentNode) home.replaceWith(host);
  };

  /** Returns whether the host has moved. */
  const place = (): boolean => {
    const open = openModals(root);
    modals = modals.filter((dialog) => open.includes(dialog));
    modals.push(...open.filter((dialog) => !modals.includes(dialog)));
    const modal = modals.at(-1);
    const parent = host.parentNode;
    if (!modal || modal.contains(home.parentNode ? home : host)) goHome();
    else if (parent !== modal) {
      if (!home.parentNode) host.before(home);
      modal.append(host);
    }
    return host.parentNode !== parent;
  };

  const observe = () =>
    observer?.observe(root, {
      subtree: true,
      attributeFilter: ["open"],
      // An application can remove an open dialog together with the host.
      childList: home.parentNode !== null,
    });

  /** Moves the toasts above the footer of an open drawer, if they would cover its buttons. */
  const clearFooter = () => {
    const drawer = modals.at(-1);
    const footer =
      drawer?.matches(".cf-drawer:not([data-side='top'])") && !viewport.dataset.position?.startsWith("top")
        ? queryAll<HTMLElement>(drawer, ".cf-drawer__footer").find(
            (item) => item.closest("dialog") === drawer,
          )
        : undefined;
    const [own, other] = [viewport.getBoundingClientRect(), footer?.getBoundingClientRect()];
    if (footer && other && own.left < other.right && other.left < own.right)
      viewport.style.setProperty(OFFSET, `${footer.offsetHeight}px`);
    else resetOffset();
  };
  const resetOffset = () => {
    if (!viewport.style.getPropertyValue(OFFSET)) return;
    viewport.style.removeProperty(OFFSET);
    if (!viewport.getAttribute("style")) viewport.removeAttribute("style");
  };

  const update = () => {
    if (destroyed) return;
    const moved = place();
    if (moved) observe();
    if (!canShow || !viewport.isConnected) return;
    const shown = viewport.matches(":popover-open");
    if (viewport.childElementCount > 0 && !shown) viewport.showPopover();
    else if (viewport.childElementCount === 0 && shown) viewport.hidePopover();
    clearFooter();
    if (!moved) return;
    // Toasts that were on the screen before the move must not enter again.
    for (const animation of viewport.getAnimations?.({ subtree: true }) ?? []) {
      if ((animation as CSSAnimation).animationName === "cf-toast-enter") animation.finish();
    }
  };

  const Observer = document.defaultView?.MutationObserver;
  const observer = Observer
    ? new Observer((records) => {
        const changed = records.filter(({ type }) => type === "attributes").map(({ target }) => target);
        if (changed.length === 0 && host.isConnected) return;
        // A dialog that has closed and opened again is on top of the others.
        modals = modals.filter((dialog) => !changed.includes(dialog));
        update();
      })
    : null;
  const view = document.defaultView;
  view?.addEventListener("resize", clearFooter);
  observe();
  update();

  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      observer?.disconnect();
      view?.removeEventListener("resize", clearFooter);
      resetOffset();
      goHome();
      attributes.restore();
    },
  };
}
