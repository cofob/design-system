import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  eventElement,
  eventHits,
  ownerDocument,
} from "./internal/dom.js";
import { createFloatingPositioner } from "./internal/floating.js";
import { createLayer } from "./internal/layers.js";
import type { Controller, MessageSuggestionModel, MessageSuggestionsModel } from "./types.js";

/** What the choice of an item needs. An adapter can show more. */
type SuggestionText = Pick<MessageSuggestionModel, "id" | "label" | "text">;

/**
 * Writes text at the cursor of a field, or in place of the selection, and focuses the field. It sends an `input`
 * event, so React, Svelte, and the suggestions of a MessageComposer see the change.
 */
export function insertText(
  input: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  start: number = input.selectionStart ?? input.value.length,
): void {
  input.focus();
  input.setRangeText(text, start, input.selectionEnd ?? input.value.length, "end");
  input.dispatchEvent(
    new InputEvent("input", { bubbles: true, composed: true, inputType: "insertText", data: text }),
  );
}

/** The word before the cursor that starts with one of the signs. */
export function findSuggestionQuery(
  text: string,
  signs: readonly string[],
): { sign: string; query: string; start: number } | null {
  const word = /\S*$/u.exec(text)![0];
  const sign = signs.find((candidate) => candidate !== "" && word.startsWith(candidate));
  if (sign === undefined) return null;
  return { sign, query: word.slice(sign.length), start: text.length - word.length };
}

/** The open list of suggestions. */
export interface SuggestionsState<Item extends SuggestionText = MessageSuggestionModel> {
  /** Accessible name of the list. */
  label: string;
  items: readonly Item[];
  /** Index of the item that Enter inserts. */
  active: number;
}

export interface SuggestionsOptions<Item extends SuggestionText = MessageSuggestionModel> {
  /** Read for each search, so it can change. */
  getSuggestions: () => readonly MessageSuggestionsModel<Item>[];
  /** Show the state in the popup, then call `update()`. */
  onChange: (state: SuggestionsState<Item> | null) => void;
}

export interface SuggestionsController extends Controller {
  /** Opens, closes, and places the popup. Call it after the popup shows the new state. */
  update(): void;
  close(): void;
}

/**
 * Suggestions for the word at the cursor of a text field. The field keeps the focus. Arrow keys choose an item,
 * Enter and Tab insert it, and Escape closes the list. The options in the popup need `data-index`.
 */
export function createSuggestionsController<Item extends SuggestionText>(
  input: HTMLInputElement | HTMLTextAreaElement,
  popup: HTMLElement,
  options: SuggestionsOptions<Item>,
): SuggestionsController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const layer = createLayer(popup);
  const positioner = createFloatingPositioner(popup, input.closest(".cf-message-composer__control") ?? input);
  let state: SuggestionsState<Item> | null = null;
  let start = 0;
  /** The word whose list is open, was closed, or has no items. */
  let word: string | null = null;
  let request: AbortController | null = null;
  attributes.remember(popup, "data-state", "data-cf-fallback-open");

  const show = (next: SuggestionsState<Item> | null) => {
    if (next === state) return;
    state = next;
    options.onChange(next);
  };
  const close = () => {
    request?.abort();
    show(null);
  };
  const search = () => {
    const suggestions = options.getSuggestions();
    const collapsed = input.selectionStart === input.selectionEnd;
    const found = collapsed
      ? findSuggestionQuery(
          input.value.slice(0, input.selectionStart ?? 0),
          suggestions.map(({ sign }) => sign),
        )
      : null;
    const next = found && `${found.start} ${found.sign}${found.query}`;
    if (next === word) return;
    word = next;
    request?.abort();
    if (!found) {
      show(null);
      return;
    }
    start = found.start;
    const current = new AbortController();
    request = current;
    const { label, search: load } = suggestions.find(({ sign }) => sign === found.sign)!;
    const apply = (items: readonly Item[]) => {
      if (!current.signal.aborted) show(items.length > 0 ? { label, items, active: 0 } : null);
    };
    const result = load(found.query, current.signal);
    if ("then" in result) result.then(apply, () => apply([]));
    else apply(result);
  };
  const choose = (index: number) => {
    const item = state?.items[index];
    const found = findSuggestionQuery(input.value.slice(0, input.selectionStart ?? 0), [
      ...options.getSuggestions().map(({ sign }) => sign),
    ]);
    close();
    if (!item || !found) return;
    insertText(input, `${item.text ?? `${found.sign}${item.label}`} `, start);
  };

  // On the document, so that React knows the new text before it renders the list.
  cleanup.add(
    addListener(ownerDocument(input), "input", (event) => {
      if (eventHits(event, input)) search();
    }),
  );
  // The cursor also moves with keys and clicks.
  cleanup.add(addListener(input, "keyup", search));
  cleanup.add(addListener(input, "click", search));
  cleanup.add(
    addListener(input, "blur", () => {
      close();
      word = null;
    }),
  );
  cleanup.add(
    addListener(input, "keydown", (event) => {
      const { key, isComposing, keyCode, altKey, ctrlKey, metaKey, shiftKey } = event as KeyboardEvent;
      if (!state || isComposing || keyCode === 229 || altKey || ctrlKey || metaKey || shiftKey) return;
      const { active, items } = state;
      if (key === "ArrowDown") show({ ...state, active: (active + 1) % items.length });
      else if (key === "ArrowUp") show({ ...state, active: (active - 1 + items.length) % items.length });
      else if (key === "Enter" || key === "Tab") choose(active);
      else if (key === "Escape") close();
      else return;
      event.preventDefault();
    }),
  );
  // The field keeps the focus.
  cleanup.add(addListener(popup, "mousedown", (event) => event.preventDefault()));
  cleanup.add(
    addListener(popup, "click", (event) => {
      const option = eventElement(event)?.closest<HTMLElement>("[data-index]");
      if (option) choose(Number(option.dataset.index));
    }),
  );

  const isOpen = () => popup.dataset.state === "open";
  const update = () => {
    const open = state !== null;
    if (open !== isOpen()) {
      popup.dataset.state = open ? "open" : "closed";
      layer.sync(open);
      if (typeof popup.showPopover !== "function") popup.toggleAttribute("data-cf-fallback-open", open);
      else if (open) popup.showPopover();
      else if (popup.isConnected) popup.hidePopover();
    }
    if (!state) return;
    positioner.update();
    popup.querySelector(`[data-index="${state.active}"]`)?.scrollIntoView?.({ block: "nearest" });
  };

  return {
    update,
    close,
    destroy() {
      request?.abort();
      cleanup.destroy();
      state = null;
      update();
      positioner.destroy();
      attributes.restore();
    },
  };
}

/** Creates the parts that a MessageComposer in HTML needs for its suggestions. */
export function addSuggestions(
  form: HTMLFormElement,
  input: HTMLTextAreaElement,
  suggestions: readonly MessageSuggestionsModel[],
  say: (text: string) => void,
  results: (count: number) => string,
): Controller {
  const document = form.ownerDocument;
  const attributes = createAttributeStore();
  const popup = document.createElement("div");
  popup.className = "cf-menu cf-message-composer__suggestions";
  popup.setAttribute("popover", "manual");
  popup.dataset.placement = "top";
  const list = document.createElement("ul");
  list.className = "cf-listbox";
  list.id = createId("cf-suggestions");
  list.setAttribute("role", "listbox");
  popup.append(list);
  form.append(popup);
  attributes.set(input, "aria-autocomplete", "list");

  const part = (name: string, content: string | Node) => {
    const element = document.createElement("span");
    element.className = `cf-listbox__${name}`;
    element.append(content);
    return element;
  };
  let shown: readonly MessageSuggestionModel[] | null = null;
  const controller = createSuggestionsController(input, popup, {
    getSuggestions: () => suggestions,
    onChange(state) {
      attributes.set(input, "aria-controls", state ? list.id : null);
      attributes.set(input, "aria-activedescendant", state ? `${list.id}-${state.active}` : null);
      if (!state) say("");
      else if (state.items !== shown) say(results(state.items.length));
      if (state && state.items !== shown) {
        list.setAttribute("aria-label", state.label);
        list.replaceChildren(
          ...state.items.map((item, index) => {
            const option = document.createElement("li");
            option.className = "cf-listbox__option";
            option.id = `${list.id}-${index}`;
            option.dataset.index = String(index);
            option.setAttribute("role", "option");
            const content = part("content", part("label", item.label));
            if (item.description) content.append(part("description", ` ${item.description}`));
            option.append(content);
            return option;
          }),
        );
      }
      shown = state?.items ?? null;
      Array.from(list.children).forEach((option, index) =>
        option.setAttribute("aria-selected", String(index === state?.active)),
      );
      controller.update();
    },
  });

  return {
    destroy() {
      controller.destroy();
      popup.remove();
      attributes.restore();
    },
  };
}
