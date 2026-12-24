import { chipLabels, createChips, createStatus, readLabels, writeValues } from "./internal/chips.js";
import { addListener, createAttributeStore, createCleanup, createId, onFormReset } from "./internal/dom.js";
import type { Controller, TagsInputLabels } from "./types.js";

export const tagsInputLabels: TagsInputLabels = {
  ...chipLabels,
  duplicate: (label) => `${label} is already added`,
  max: (max) => `Add no more than ${max}.`,
};

export interface AddTagsOptions {
  max?: number | undefined;
  /** Returns an error text for a value that is not valid. */
  validate?: ((value: string) => string | undefined) | undefined;
  labels: TagsInputLabels;
}

export interface AddTagsResult {
  values: string[];
  /** Values that are not valid or do not fit, separated with commas. */
  rest: string;
  error: string;
  /** Text for the live region. */
  announcement: string;
}

/** Adds the values of a text that is separated with commas, tabs, or line breaks. Skips duplicates. */
export function addTags(current: readonly string[], text: string, options: AddTagsOptions): AddTagsResult {
  const { max = Infinity, validate, labels } = options;
  const values = [...current];
  const added: string[] = [];
  const duplicates: string[] = [];
  const rejected: string[] = [];
  let error = "";
  for (const part of text.split(/[,\t\r\n]/)) {
    const value = part.trim();
    if (!value) continue;
    if (values.includes(value)) {
      duplicates.push(value);
      continue;
    }
    const problem = values.length >= max ? labels.max(max) : validate?.(value);
    if (problem) {
      error ||= problem;
      rejected.push(value);
    } else {
      values.push(value);
      added.push(value);
    }
  }
  return {
    values,
    rest: rejected.join(", "),
    error,
    announcement: [
      added.length > 0 && labels.added(added.join(", ")),
      duplicates.length > 0 && labels.duplicate(duplicates.join(", ")),
    ]
      .filter(Boolean)
      .join(". "),
  };
}

export interface TagEntry {
  /** Text that waits for Enter or a comma. */
  text: string;
  result: AddTagsResult;
}

/** Adds the values before the last comma of typed text. Returns null if the text has no comma. */
export function addTypedTags(
  current: readonly string[],
  text: string,
  options: AddTagsOptions,
): TagEntry | null {
  const comma = text.lastIndexOf(",");
  if (comma < 0) return null;
  const result = addTags(current, text.slice(0, comma), options);
  return { text: [result.rest, text.slice(comma + 1).trimStart()].filter(Boolean).join(", "), result };
}

/** Adds a pasted list together with the text around the caret. Returns null if the paste is one value. */
export function addPastedTags(
  current: readonly string[],
  input: HTMLInputElement,
  pasted: string,
  options: AddTagsOptions,
): TagEntry | null {
  if (!/[,\t\r\n]/.test(pasted.trim())) return null;
  const start = input.selectionStart ?? input.value.length;
  const text = input.value.slice(0, start) + pasted + input.value.slice(input.selectionEnd ?? start);
  const result = addTags(current, text, options);
  return { text: result.rest, result };
}

export interface TagsInputControllerOptions {
  validate?: (value: string) => string | undefined;
  onValueChange?: (value: string[]) => void;
}

export interface TagsInputController extends Controller {
  getValue(): string[];
  setValue(value: readonly string[]): void;
}

/** Turns a text input into a field for several free text values. */
export function createTagsInputController(
  root: HTMLElement,
  options: TagsInputControllerOptions = {},
): TagsInputController {
  const input = root.querySelector<HTMLInputElement>("[data-cf-tags-input-control]");
  if (!input) throw new Error("TagsInput requires an input.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const select = root.querySelector<HTMLSelectElement>("select[data-cf-tags-input-value]");
  const hint = root.querySelector<HTMLElement>(".cf-field__hint");
  const labels = readLabels(root, tagsInputLabels);
  const status = createStatus(root, "data-cf-tags-input-status");
  const errorText = root.ownerDocument.createElement("div");
  errorText.className = "cf-field__error";
  errorText.id = createId("cf-tags-input-error");
  errorText.setAttribute("role", "alert");
  const describedBy = input.getAttribute("aria-describedby");
  const { required } = input;
  const max = Number(root.dataset.max) || undefined;
  const initial = Array.from(select?.selectedOptions ?? [], (option) => option.value);
  let values = initial;

  const label = input.labels?.[0];
  if (label && !label.id) attributes.set(label, "id", createId("cf-tags-input-label"));

  const showError = (text: string) => {
    if (errorText.textContent === text) return;
    errorText.textContent = text;
    input.setCustomValidity(text);
    attributes.set(input, "aria-invalid", text ? "true" : null);
    attributes.set(
      input,
      "aria-describedby",
      text ? [describedBy, errorText.id].filter(Boolean).join(" ") : describedBy,
    );
    if (hint) hint.hidden = Boolean(text);
    if (text) input.parentElement?.after(errorText);
    else errorText.remove();
  };
  const render = () => {
    const items = values.map((value) => ({ value, label: value }));
    chips.render(items);
    writeValues(select, items);
    if (required) {
      attributes.set(input, "required", values.length > 0 ? null : "");
      attributes.set(input, "aria-required", "true");
    }
  };
  const change = (next: readonly string[]) => {
    if (next.length === values.length && next.every((value, index) => value === values[index])) return;
    values = [...next];
    render();
    options.onValueChange?.([...values]);
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const remove = (value: string) => {
    status.say(labels.removed(value));
    showError("");
    change(values.filter((entry) => entry !== value));
  };
  const accept = ({ text, result }: TagEntry) => {
    input.value = text;
    status.say(result.announcement);
    showError(result.error);
    change(result.values);
  };
  const addOptions: AddTagsOptions = { max, validate: options.validate, labels };
  const commit = () => {
    const result = addTags(values, input.value, addOptions);
    accept({ text: result.rest, result });
  };
  const chips = createChips(input, { labels, onRemove: remove, focusInput: () => input.focus() });

  const handleInput = () => {
    showError("");
    const entry = addTypedTags(values, input.value, addOptions);
    if (entry) accept(entry);
  };
  cleanup.add(
    addListener(input, "input", (event) => {
      if (!(event as InputEvent).isComposing) handleInput();
    }),
  );
  cleanup.add(addListener(input, "compositionend", handleInput));
  cleanup.add(
    addListener(input, "paste", (event) => {
      const pasted = (event as ClipboardEvent).clipboardData?.getData("text") ?? "";
      const entry = input.readOnly ? null : addPastedTags(values, input, pasted, addOptions);
      if (!entry) return;
      event.preventDefault();
      accept(entry);
    }),
  );
  cleanup.add(
    addListener(input, "keydown", (event) => {
      const { key, isComposing, keyCode, repeat } = event as KeyboardEvent;
      if (isComposing || keyCode === 229 || input.readOnly) return;
      if (key === "Enter" && input.value.trim()) {
        event.preventDefault();
        commit();
      } else if (key === "Backspace" && input.value === "" && !repeat) {
        const last = values.at(-1);
        if (last !== undefined) remove(last);
      }
    }),
  );
  cleanup.add(
    addListener(root, "focusout", (event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      // Another window has the focus now, and the user can come back to the text.
      if (input.matches(":focus")) return;
      if (input.value.trim() && !(next && root.contains(next))) commit();
    }),
  );
  cleanup.add(
    onFormReset(input, () => {
      showError("");
      status.say("");
      change(initial);
    }),
  );
  render();

  return {
    getValue: () => [...values],
    setValue: change,
    destroy() {
      cleanup.destroy();
      chips.destroy();
      showError("");
      status.destroy();
      attributes.restore();
    },
  };
}
