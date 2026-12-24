import { addListener, createCleanup, eventElement } from "./internal/dom.js";
import type { Controller, DesignSystemRoot } from "./types.js";

/**
 * Blocks the clicks on each button below a root while it has `data-loading="true"`. The button is not
 * `disabled`, so it keeps the focus. Enter in a form field clicks the submit button, so it is blocked too.
 */
export function createLoadingButtonController(root: DesignSystemRoot | HTMLButtonElement): Controller {
  const cleanup = createCleanup();
  cleanup.add(
    addListener(
      root,
      "click",
      (event) => {
        if (!eventElement(event)?.closest("button[data-loading='true']")) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true,
    ),
  );
  return cleanup;
}
