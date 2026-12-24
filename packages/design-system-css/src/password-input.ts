import { addListener, createAttributeStore, createCleanup, ownerDocument, rootOf } from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface PasswordInputController extends Controller {
  setVisible(visible: boolean): void;
}

/** Shows or hides the text of a password input. The focus, caret, and selection stay as they are. */
export function setPasswordVisible(input: HTMLInputElement, visible: boolean): void {
  const type = visible ? "text" : "password";
  if (input.type === type) return;
  const { selectionStart, selectionEnd, selectionDirection } = input;
  input.type = type;
  if (rootOf(input).activeElement === input) {
    // Chrome moves the caret to the start in the next layout, so the layout has to come first.
    input.getBoundingClientRect();
    input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
  }
}

/**
 * Hides the text before the form is submitted, so that the browser does not store it as normal text.
 * Returns a cleanup function.
 */
export function hidePasswordOnSubmit(input: HTMLInputElement, onHide: () => void): () => void {
  return addListener(
    ownerDocument(input),
    "submit",
    (event) => {
      if (!input.form || event.target !== input.form) return;
      setPasswordVisible(input, false);
      onHide();
    },
    true,
  );
}

/** Adds a button that shows and hides the text of a native password input. */
export function createPasswordInputController(root: HTMLElement): PasswordInputController {
  const input = root.querySelector<HTMLInputElement>("input");
  const toggle = root.querySelector<HTMLButtonElement>("[data-cf-password-toggle]");
  if (!input || !toggle) throw new Error("PasswordInput requires an input and a toggle button.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  attributes.remember(input, "type");
  const reflect = (visible: boolean) => attributes.set(toggle, "aria-pressed", String(visible));
  const setVisible = (visible: boolean) => {
    setPasswordVisible(input, visible);
    reflect(visible);
  };
  // A pressed pointer would move the focus from the input to the button.
  cleanup.add(addListener(toggle, "mousedown", (event) => event.preventDefault()));
  cleanup.add(addListener(toggle, "click", () => setVisible(input.type === "password")));
  cleanup.add(hidePasswordOnSubmit(input, () => reflect(false)));
  reflect(input.type !== "password");

  return {
    setVisible,
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
