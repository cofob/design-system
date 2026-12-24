import { addListener, createAttributeStore, createCleanup } from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface SearchFieldControllerOptions {
  /** Receives the text when the user presses Enter. */
  onSearch?: (value: string) => void;
}

export interface SearchFieldController extends Controller {
  clear(): void;
}

/** Empties the input as if the user did it: listeners and frameworks receive input and change events. */
export function clearSearchField(input: HTMLInputElement): void {
  if (input.disabled || input.readOnly || !input.value) return;
  // React replaces the setter of the element and ignores events for values that are written through it.
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input) as object, "value")?.set?.call(input, "");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Escape clears a field with text. Enter reports the text and still submits the form. */
export function handleSearchFieldKey(event: KeyboardEvent, onSearch?: (value: string) => void): void {
  const input = event.target as HTMLInputElement;
  if (event.isComposing) return;
  if (event.key === "Enter") onSearch?.(input.value);
  if (event.key === "Escape" && input.value && !input.disabled && !input.readOnly) {
    // The same key must not also close a dialog around the field.
    event.preventDefault();
    clearSearchField(input);
  }
}

/** Adds a clear button and the Escape key to a labelled native search input. */
export function createSearchFieldController(
  root: HTMLElement,
  options: SearchFieldControllerOptions = {},
): SearchFieldController {
  const input = root.querySelector<HTMLInputElement>("input");
  if (!input) throw new Error("SearchField requires an input.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const button = root.querySelector<HTMLButtonElement>("[data-cf-search-clear]");
  const clear = () => {
    clearSearchField(input);
    input.focus();
  };
  // CSS hides the clear button of an empty field with :placeholder-shown, which needs a placeholder.
  if (!input.placeholder) attributes.set(input, "placeholder", " ");
  cleanup.add(
    addListener(input, "keydown", (event) => {
      if (!event.defaultPrevented) handleSearchFieldKey(event as KeyboardEvent, options.onSearch);
    }),
  );
  if (button) cleanup.add(addListener(button, "click", clear));

  return {
    clear,
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
