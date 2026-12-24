import { addListener, createCleanup, eventElement, ownerDocument, rootOf } from "./internal/dom.js";
import type { Controller, DesignSystemRoot } from "./types.js";

/**
 * Moves the focus to the target of a skip link without a change of the URL. Does nothing if the target is not in
 * the page, or if the click opens a new tab. Returns whether the focus has moved.
 */
export function followSkipLink(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    return false;
  const link = eventElement(event)?.closest<HTMLAnchorElement>("a[href^='#']");
  if (!link) return false;
  let id = link.getAttribute("href")!.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // The ID is not encoded.
  }
  const target = id ? (rootOf(link).getElementById(id) ?? ownerDocument(link).getElementById(id)) : null;
  if (!target) return false;
  event.preventDefault();
  target.focus({ preventScroll: true });
  if (rootOf(target).activeElement !== target) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    target.focus({ preventScroll: true });
  }
  target.scrollIntoView?.();
  return true;
}

/** Handles the clicks on each `.cf-skip-link` below a root. */
export function createSkipLinkController(root: DesignSystemRoot): Controller {
  const cleanup = createCleanup();
  cleanup.add(
    addListener(root, "click", (event) => {
      if (eventElement(event)?.closest(".cf-skip-link")) followSkipLink(event as MouseEvent);
    }),
  );
  return cleanup;
}
