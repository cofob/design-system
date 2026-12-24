import { addListener, createCleanup, eventElement, queryAll, rootOf } from "./internal/dom.js";
import type { Controller } from "./types.js";

/** Options of `createReactionsController`. */
export interface ReactionsControllerOptions {
  /** The adapter changes the buttons itself. */
  managed?: boolean;
}

/**
 * Turns the reactions of an HTML page on and off and changes their numbers. A reaction without people goes away, and the
 * focus goes to the next one.
 */
export function createReactionsController(
  root: HTMLElement,
  { managed = false }: ReactionsControllerOptions = {},
): Controller {
  const cleanup = createCleanup();
  const buttons = () => queryAll<HTMLButtonElement>(root, "button");
  let focused: { element: Element; index: number } | null = null;

  cleanup.add(
    addListener(root, "focusin", (event) => {
      const button = eventElement(event)?.closest("button");
      focused = button ? { element: button, index: buttons().indexOf(button) } : null;
    }),
  );
  cleanup.add(
    addListener(root, "focusout", () => {
      const { element } = focused ?? {};
      // A button that goes away with the focus gives it to the next one.
      queueMicrotask(() => {
        if (focused && focused.element === element && element?.isConnected) focused = null;
      });
    }),
  );
  const observer = new MutationObserver(() => {
    if (!focused || focused.element.isConnected) return;
    const { index } = focused;
    focused = null;
    const active = rootOf(root).activeElement;
    if (active && active !== root.ownerDocument.body) return;
    const rest = buttons();
    (rest[Math.min(index, rest.length - 1)] as HTMLElement | undefined)?.focus();
  });
  observer.observe(root, { childList: true, subtree: true });
  cleanup.add(() => observer.disconnect());

  if (!managed) {
    cleanup.add(
      addListener(root, "click", (event) => {
        const button = eventElement(event)?.closest<HTMLElement>(".cf-reactions__item[aria-pressed]");
        const count = button?.querySelector(".cf-reactions__count");
        if (!button || !count || event.defaultPrevented) return;
        const pressed = button.getAttribute("aria-pressed") !== "true";
        const next = Number(count.textContent) + (pressed ? 1 : -1);
        // The page must update a formatted count, such as 1.2K.
        if (Number.isNaN(next)) button.setAttribute("aria-pressed", String(pressed));
        else if (next <= 0) button.closest("li")?.remove();
        else {
          button.setAttribute("aria-pressed", String(pressed));
          count.textContent = String(next);
        }
      }),
    );
  }
  return cleanup;
}
