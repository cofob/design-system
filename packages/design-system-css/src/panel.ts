import { createScrollFocusController } from "./scroll-focus.js";
import type { Controller } from "./types.js";

/** Lets a person scroll the body of a panel with the keyboard if nothing in it can have the focus. */
export function createPanelController(root: HTMLElement): Controller {
  const body = Array.from(root.children).find((child) => child.classList.contains("cf-panel__body"));
  return body ? createScrollFocusController(body as HTMLElement) : { destroy() {} };
}
