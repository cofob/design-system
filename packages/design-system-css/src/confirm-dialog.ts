import { createDialogController, type DialogController, type DialogControllerOptions } from "./dialog.js";
import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  eventElement,
  queryAll,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface ConfirmDialogControllerOptions extends Omit<DialogControllerOptions, "closeOnBackdrop"> {
  /** Runs when the user confirms. The dialog stays open while a returned promise is pending. */
  onConfirm?: () => unknown;
  /** Returns the text for a failed action. By default the authored error text shows. */
  formatError?: (error: unknown) => string;
}

export interface ConfirmDialogController extends DialogController {
  isPending(): boolean;
}

/**
 * Adds confirm, pending, and error behavior to a dialog. The confirm button closes it with the return value
 * `confirm`, and every other way to close it returns an empty string.
 */
export function createConfirmDialogController(
  dialog: HTMLDialogElement,
  options: ConfirmDialogControllerOptions = {},
): ConfirmDialogController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const buttons = queryAll<HTMLButtonElement>(
    dialog,
    "[data-cf-confirm-dialog-accept], [data-cf-dialog-close]",
  );
  const errorElement = dialog.querySelector<HTMLElement>("[data-cf-confirm-dialog-error]");
  const authoredError = errorElement?.textContent ?? "";
  const spinner = dialog.ownerDocument.createElement("span");
  spinner.className = "cf-button__spinner";
  spinner.setAttribute("aria-hidden", "true");
  /** Identifies the running action. A result that arrives after the dialog closes is ignored. */
  let running: symbol | null = null;
  let reopening = false;

  const setPending = (accept: HTMLElement | null) => {
    for (const button of buttons) attributes.set(button, "aria-disabled", accept ? "true" : null);
    for (const button of buttons.filter((item) => item.hasAttribute("data-cf-confirm-dialog-accept"))) {
      attributes.set(button, "aria-busy", button === accept ? "true" : null);
      attributes.set(button, "data-loading", button === accept ? "true" : null);
    }
    if (accept) accept.prepend(spinner);
    else spinner.remove();
  };
  const setError = (message: string | null) => {
    if (!errorElement) return;
    attributes.set(errorElement, "hidden", message === null ? "" : null);
    errorElement.textContent = message ?? authoredError;
  };
  const reset = () => {
    running = null;
    setPending(null);
    setError(null);
  };

  const { onConfirm, formatError, onOpenChange, ...dialogOptions } = options;
  const base = createDialogController(dialog, {
    ...dialogOptions,
    closeOnBackdrop: false,
    onOpenChange(open) {
      // Escape keeps the last return value, which can be the `confirm` of an earlier opening.
      if (open) dialog.returnValue = "";
      if (!open && running) {
        // The browser can force the dialog closed, for example on a second Escape press.
        reopening = true;
        queueMicrotask(() => {
          base.open();
          reopening = false;
        });
        return;
      }
      if (reopening) return;
      if (!open) reset();
      onOpenChange?.(open);
    },
  });

  const close = (returnValue?: string) => {
    if (running) reset();
    base.close(returnValue);
  };
  const accept = async (button: HTMLElement) => {
    setError(null);
    const run = Symbol("confirm");
    running = run;
    try {
      const result = onConfirm?.();
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === "function") {
        if (running === run) setPending(button);
        await result;
      }
      if (running === run) close("confirm");
    } catch (error) {
      if (running !== run) return;
      running = null;
      setPending(null);
      setError(formatError ? formatError(error) : authoredError);
    }
  };

  cleanup.add(
    addListener(
      dialog,
      "click",
      (event) => {
        const button = eventElement(event)?.closest<HTMLElement>(
          "[data-cf-confirm-dialog-accept], [data-cf-dialog-close]",
        );
        if (!button || button.closest("dialog") !== dialog) return;
        if (running) {
          event.preventDefault();
          event.stopPropagation();
        } else if (button.hasAttribute("data-cf-confirm-dialog-accept")) void accept(button);
      },
      true,
    ),
  );
  cleanup.add(
    addListener(dialog, "cancel", (event) => {
      if (event.target === dialog && running) event.preventDefault();
    }),
  );

  return {
    ...base,
    close,
    toggle(force) {
      if (force ?? !base.isOpen()) base.open();
      else close();
    },
    isPending: () => running !== null,
    destroy() {
      running = null;
      spinner.remove();
      cleanup.destroy();
      base.destroy();
      attributes.restore();
      if (errorElement) errorElement.textContent = authoredError;
    },
  };
}

export interface ConfirmOptions {
  title: string;
  description?: string;
  /** Text of the confirm button. */
  confirmLabel?: string;
  /** Text of the cancel button. */
  cancelLabel?: string;
  /** `danger` gives a red confirm button and puts the first focus on the cancel button. */
  tone?: "neutral" | "danger";
  /** Runs before the dialog closes. The dialog stays open while a returned promise is pending. */
  onConfirm?: () => unknown;
  /** Returns the text for a failed `onConfirm`. */
  formatError?: (error: unknown) => string;
}

export interface ConfirmController extends Controller {
  /** Resolves with true when the user confirms, and with false in all other cases. */
  confirm(options: ConfirmOptions): Promise<boolean>;
}

interface ConfirmRequest {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
  /** Set while the request is on the screen. */
  dialog?: HTMLDialogElement;
  dismiss?: () => void;
}

/** Text that `formatError` replaces. */
export const CONFIRM_ERROR_MESSAGE = "The action failed. Try again.";

/** Requests of the whole page, so that two owners never open two confirmations at once. */
const queue: ConfirmRequest[] = [];

function createElement(tag: string, className: string, text?: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createConfirmDialogElement(options: ConfirmOptions): HTMLDialogElement {
  const { title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", tone = "neutral" } = options;
  const id = createId("cf-confirm");
  const dialog = createElement("dialog", "cf-dialog cf-confirm-dialog") as HTMLDialogElement;
  dialog.id = id;
  dialog.setAttribute("role", "alertdialog");
  dialog.setAttribute("aria-labelledby", `${id}-title`);
  const heading = createElement("h2", "cf-dialog__title", title);
  heading.id = `${id}-title`;
  const text = createElement("div", "");
  text.append(heading);
  if (description) {
    const paragraph = createElement("p", "cf-dialog__description", description);
    paragraph.id = `${id}-description`;
    dialog.setAttribute("aria-describedby", paragraph.id);
    text.append(paragraph);
  }
  const header = createElement("header", "cf-dialog__header");
  header.append(text);
  const error = createElement("p", "cf-confirm-dialog__error", CONFIRM_ERROR_MESSAGE);
  error.setAttribute("role", "alert");
  error.setAttribute("data-cf-confirm-dialog-error", "");
  error.hidden = true;
  const cancel = createElement("button", "cf-button", cancelLabel) as HTMLButtonElement;
  cancel.type = "button";
  cancel.dataset.variant = "secondary";
  cancel.setAttribute("data-cf-dialog-close", "");
  const accept = createElement("button", "cf-button", confirmLabel) as HTMLButtonElement;
  accept.type = "button";
  accept.dataset.variant = tone === "danger" ? "danger" : "primary";
  accept.setAttribute("data-cf-confirm-dialog-accept", "");
  (tone === "danger" ? cancel : accept).autofocus = true;
  const footer = createElement("footer", "cf-dialog__footer");
  footer.append(cancel, accept);
  const surface = createElement("div", "cf-dialog__surface");
  surface.append(header, error, footer);
  dialog.append(surface);
  return dialog;
}

function showNext(): void {
  const request = queue[0];
  if (!request || request.dismiss) return;
  const dialog = createConfirmDialogElement(request.options);
  const { onConfirm, formatError } = request.options;
  const controller = createConfirmDialogController(dialog, {
    ...(onConfirm ? { onConfirm } : {}),
    ...(formatError ? { formatError } : {}),
    onOpenChange(open) {
      if (open) return;
      const confirmed = dialog.returnValue === "confirm";
      // The dialog returns focus in the next microtask. Settle after that.
      queueMicrotask(() =>
        queueMicrotask(() => {
          controller.destroy();
          dialog.remove();
          queue.splice(queue.indexOf(request), 1);
          request.resolve(confirmed);
          showNext();
        }),
      );
    },
  });
  request.dialog = dialog;
  request.dismiss = () => controller.close();
  document.body.append(dialog);
  controller.open();
}

/**
 * Asks for a confirmation from code. It adds its own dialog to the end of `<body>`, so the page needs no markup
 * for it, only the stylesheet. Calls wait for the confirmation that is already on the screen.
 */
export function createConfirm(): ConfirmController {
  const own = new Set<ConfirmRequest>();
  let destroyed = false;
  return {
    confirm(options) {
      if (destroyed || typeof document === "undefined") return Promise.resolve(false);
      return new Promise((resolve) => {
        const request: ConfirmRequest = {
          options,
          resolve(confirmed) {
            own.delete(request);
            resolve(confirmed);
          },
        };
        // A page swap can remove the open dialog without a close event. It must not block the queue.
        if (queue[0]?.dialog?.isConnected === false) queue[0].dismiss?.();
        own.add(request);
        queue.push(request);
        showNext();
      });
    },
    destroy() {
      destroyed = true;
      for (const request of [...own]) {
        if (request.dismiss) request.dismiss();
        else {
          queue.splice(queue.indexOf(request), 1);
          request.resolve(false);
        }
      }
    },
  };
}
