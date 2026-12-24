import { addListener, createAttributeStore, createCleanup, rootOf } from "./internal/dom.js";
import { createStatus } from "./internal/chips.js";
import { addSuggestions } from "./suggestions.js";
import { handleFormattingKey } from "./text-marks.js";
import { createFileDropController } from "./file-drop.js";
import type { Controller, MessageSuggestionsModel } from "./types.js";

/** Options of `createMessageComposerController`. */
export interface MessageComposerControllerOptions {
  /** Lists that open while the person types a word that starts with a sign. */
  suggestions?: readonly MessageSuggestionsModel[];
  /** Receives files that the person pastes, or drops on the composer or on the Panel around it. */
  onFiles?: (files: File[]) => void;
}

/** Announces the number of suggestions. */
export const suggestionResultsLabel = (count: number): string =>
  count === 1 ? "1 suggestion" : `${count} suggestions`;

/**
 * Whether a key press in a message field sends the message. Shift+Enter, Enter that confirms text in an input
 * method editor, and Enter on a touch keyboard do not.
 */
export function isSendKey(event: KeyboardEvent): boolean {
  if (event.key !== "Enter" || event.shiftKey) return false;
  // Safari ends the composition before this event and reports only the key code.
  if (event.isComposing || event.keyCode === 229) return false;
  return !(globalThis.matchMedia?.("(hover: none) and (pointer: coarse)").matches ?? false);
}

/**
 * Adds the Enter key to a message form, and blocks empty messages if the textarea is `required`. With
 * `data-formatting="true"`, shortcuts add Markdown marks. Listen to the native `submit` event to send the message. Set `aria-busy="true"` on the form while you send it, and reset the form after that.
 */
export function createMessageComposerController(
  form: HTMLFormElement,
  options: MessageComposerControllerOptions = {},
): Controller {
  const input = form.querySelector("textarea");
  const button = form.querySelector<HTMLButtonElement>("[data-cf-message-send]");
  if (!input) throw new Error("MessageComposer requires a textarea.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const readOnly = input.readOnly;
  let active = true;

  const isPending = () => form.getAttribute("aria-busy") === "true";
  const canSend = () => !isPending() && !input.disabled && (!input.required || input.value.trim() !== "");
  const sync = () => {
    attributes.set(input, "readonly", readOnly || isPending() ? "" : null);
    if (button) attributes.set(button, "aria-disabled", canSend() ? null : "true");
  };

  if (options.suggestions) {
    const status = createStatus(form, "data-cf-message-status");
    const results = form.dataset.resultsLabel;
    cleanup.add(() => status.destroy());
    // Before the key that sends the message.
    const suggestions = addSuggestions(form, input, options.suggestions, status.say, (count) =>
      results === undefined ? suggestionResultsLabel(count) : results.replace("{count}", String(count)),
    );
    cleanup.add(() => suggestions.destroy());
  }
  if (options.onFiles) {
    const files = createFileDropController(form, options.onFiles);
    cleanup.add(() => files.destroy());
  }
  cleanup.add(addListener(input, "input", sync));
  cleanup.add(
    addListener(input, "keydown", (event) => {
      if (event.defaultPrevented) return;
      if (form.dataset.formatting === "true" && handleFormattingKey(event as KeyboardEvent)) return;
      if (!isSendKey(event as KeyboardEvent)) return;
      event.preventDefault();
      if (canSend()) form.requestSubmit();
    }),
  );
  if (button) {
    cleanup.add(
      addListener(button, "click", (event) => {
        if (canSend()) return;
        // Without this, the browser shows its own message about the required field.
        event.preventDefault();
        input.focus();
      }),
    );
  }
  cleanup.add(
    // Capture runs before the submit listeners of the page.
    addListener(
      form,
      "submit",
      (event) => {
        if (canSend()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true,
    ),
  );
  cleanup.add(
    addListener(form, "reset", () => {
      setTimeout(() => {
        if (!active) return;
        sync();
        // The reset follows a sent message, so the next one can be written.
        if (button && rootOf(form).activeElement === button) input.focus();
      });
    }),
  );
  const observer = new MutationObserver(sync);
  observer.observe(form, { attributeFilter: ["aria-busy"] });
  observer.observe(input, { attributeFilter: ["disabled", "required"] });
  sync();

  return {
    destroy() {
      active = false;
      observer.disconnect();
      cleanup.destroy();
      attributes.restore();
    },
  };
}
