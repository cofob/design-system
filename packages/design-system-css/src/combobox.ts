import { chipLabels, createChips, createStatus, readLabels, writeValues } from "./internal/chips.js";
import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  eventElement,
  isDisabled,
  onFormReset,
  ownerDocument,
  queryAll,
} from "./internal/dom.js";
import { createOptionsLoader, type OptionsLoadState } from "./options-loader.js";
import type { ComboboxLabels, ComboboxOption, Controller } from "./types.js";

export const comboboxLabels: ComboboxLabels = {
  ...chipLabels,
  clear: "Clear",
  loading: "Loading options",
  loadError: "Could not load the options",
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
};

export interface ComboboxOptionGroup<Option> {
  label: string | undefined;
  options: Option[];
}

/** Collects the options with the same heading, in the order in which the headings appear. */
export function groupComboboxOptions<Option extends { group?: string }>(
  options: readonly Option[],
): ComboboxOptionGroup<Option>[] {
  const groups = new Map<string | undefined, ComboboxOptionGroup<Option>>();
  for (const option of options) {
    const group = groups.get(option.group) ?? { label: option.group, options: [] };
    groups.set(option.group, group);
    group.options.push(option);
  }
  return [...groups.values()];
}

export interface ComboboxControllerOptions {
  openOnFocus?: boolean;
  /** Loads the options while the user types. Empty text shows the options in the markup. */
  loadOptions?: (query: string, signal: AbortSignal) => Promise<readonly ComboboxOption[]>;
  /** Reports the value of a Combobox with one value. */
  onValueChange?: (value: string, label: string) => void;
  /** Reports the values of a Combobox with several values. */
  onValuesChange?: (values: string[]) => void;
}

export interface ComboboxController extends Controller {
  open(): void;
  close(): void;
  /** Selects an option. In a Combobox with several values it also removes a selected one. */
  select(value: string): void;
  /** Removes the value and the text. */
  clear(): void;
  /** The value, or the first of several values. */
  getValue(): string;
  getValues(): string[];
  isOpen(): boolean;
}

interface OptionRecord {
  element: HTMLElement;
  value: string;
  label: string;
  searchText: string;
}

const optionSelector = "[role='option']:not(.cf-combobox__empty), [data-cf-combobox-option]";

/** Enhances the shared input/listbox combobox markup with filtering and complete keyboard navigation. */
export function createComboboxController(
  root: HTMLElement,
  options: ComboboxControllerOptions = {},
): ComboboxController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(root);
  const input = root.querySelector<HTMLInputElement>("[data-cf-combobox-input], [role='combobox']");
  const listbox = root.querySelector<HTMLElement>("[data-cf-combobox-listbox], [role='listbox']");
  const valueControl = root.querySelector<HTMLInputElement | HTMLSelectElement>("[data-cf-combobox-value]");
  const clearButton = root.querySelector<HTMLButtonElement>("[data-cf-combobox-clear]");

  if (!input || !listbox) {
    throw new Error("Combobox requires an input and a listbox.");
  }

  // A `select multiple` holds the values of a Combobox with several values.
  const valueSelect = valueControl?.nodeName === "SELECT" ? (valueControl as HTMLSelectElement) : null;
  const valueInput = valueSelect ? null : valueControl;
  const multiple = valueSelect !== null;
  const labels = readLabels(root, { ...comboboxLabels, noResults: "No results found" });
  const status = createStatus(root, "data-cf-combobox-status");
  const { required } = input;

  attributes.remember(input, "aria-expanded", "aria-activedescendant");
  attributes.remember(root, "data-state", "data-value");
  attributes.remember(listbox, "hidden");
  if (!listbox.id) attributes.set(listbox, "id", createId("cf-combobox-listbox"));
  attributes.set(input, "role", "combobox");
  attributes.set(input, "aria-autocomplete", "list");
  attributes.set(input, "aria-controls", listbox.id);
  attributes.set(listbox, "role", "listbox");
  if (multiple) attributes.set(listbox, "aria-multiselectable", "true");
  const labelElement = input.labels?.[0];
  if (labelElement) {
    if (!labelElement.id) attributes.set(labelElement, "id", createId("cf-combobox-label"));
    if (!listbox.hasAttribute("aria-label") && !listbox.hasAttribute("aria-labelledby"))
      attributes.set(listbox, "aria-labelledby", labelElement.id);
  }

  // Shown in the listbox instead of the options.
  const message = document.createElement("div");
  message.className = "cf-combobox__empty";
  // A listbox must contain an option.
  message.setAttribute("role", "option");
  message.setAttribute("aria-disabled", "true");
  message.setAttribute("aria-selected", "false");

  let openState = false;
  let active: OptionRecord | null = null;
  let records: OptionRecord[] = [];
  const authoredHidden = new WeakMap<HTMLElement, boolean>();
  const knownLabels = new Map<string, string>();
  for (const option of valueSelect?.options ?? []) knownLabels.set(option.value, option.text);
  let values: string[] = valueSelect
    ? Array.from(valueSelect.selectedOptions, (option) => option.value)
    : [valueInput?.value ?? root.dataset.value ?? ""];
  const initialValues = values;
  let loadState: OptionsLoadState = "idle";
  let authoredNodes: Node[] = [];
  let focusSilently = false;

  const isSelected = (record: OptionRecord) => values.includes(record.value);
  const visibleRecords = () =>
    records.filter((record) => !record.element.hidden && !isDisabled(record.element));
  const selectedRecord = () => (multiple ? undefined : records.find(isSelected));
  const committedLabel = () =>
    multiple ? undefined : (selectedRecord()?.label ?? (values[0] ? knownLabels.get(values[0]) : undefined));
  // The committed label is not a query: reopening must offer every alternative.
  const query = () => (input.value === committedLabel() ? "" : input.value.trim());
  const labelOf = (value: string) => knownLabels.get(value) ?? value;

  const observer = new MutationObserver(() => refresh());
  /** Applies pending changes of the options at once. */
  const sync = () => {
    if (observer.takeRecords().length > 0) refresh();
  };
  /** Changes the content of the listbox without a new refresh. */
  const mutate = (change: () => void) => {
    sync();
    change();
    observer.takeRecords();
  };

  const setActive = (record: OptionRecord | null) => {
    active = record;
    for (const candidate of records) candidate.element.toggleAttribute("data-active", candidate === record);
    if (record) input.setAttribute("aria-activedescendant", record.element.id);
    else input.removeAttribute("aria-activedescendant");
    record?.element.scrollIntoView?.({ block: "nearest" });
  };
  const syncClear = () => {
    if (clearButton)
      clearButton.hidden =
        input.disabled || input.readOnly || (input.value === "" && !values.some((value) => value !== ""));
  };
  const syncSelection = () => {
    for (const record of records) record.element.setAttribute("aria-selected", String(isSelected(record)));
    if (multiple) {
      const items = values.map((value) => ({ value, label: labelOf(value) }));
      chips?.render(items);
      writeValues(valueSelect, items);
      if (required) {
        attributes.set(input, "required", values.length > 0 ? null : "");
        attributes.set(input, "aria-required", "true");
      }
    } else {
      root.dataset.value = values[0] ?? "";
      if (valueInput) valueInput.value = values[0] ?? "";
    }
    syncClear();
  };
  /** Shows the options that match the text, or the message that replaces them. */
  const applyFilter = () => {
    const text = loadState === "idle" ? query().toLocaleLowerCase() : "";
    for (const { element, searchText } of records) {
      element.hidden = authoredHidden.get(element) || !searchText.includes(text);
    }
    for (const group of queryAll<HTMLElement>(listbox, "[role='group']")) {
      attributes.remember(group, "hidden");
      group.hidden = !records.some(({ element }) => !element.hidden && group.contains(element));
    }
    const empty = !records.some(({ element }) => !element.hidden);
    mutate(() => {
      message.textContent =
        loadState === "loading"
          ? labels.loading
          : loadState === "error"
            ? labels.loadError
            : labels.noResults;
      if (empty) listbox.append(message);
      else message.remove();
    });
  };
  const announceResults = () => {
    const count = records.filter(({ element }) => !element.hidden).length;
    status.say(count > 0 ? labels.results(count) : (message.textContent ?? ""));
  };
  const showLabel = () => {
    const label = committedLabel();
    if (label !== undefined) input.value = label;
  };
  function refresh() {
    records = queryAll<HTMLElement>(listbox!, optionSelector).map((element) => {
      if (!authoredHidden.has(element)) {
        authoredHidden.set(element, Boolean(element.hidden));
        if (loadState === "idle")
          attributes.remember(element, "hidden", "id", "role", "aria-selected", "data-active");
      }
      if (!element.id) element.id = createId("cf-combobox-option");
      if (!element.hasAttribute("role")) element.setAttribute("role", "option");
      const text = element.textContent ?? "";
      const label = element.dataset.label ?? text.trim();
      return {
        element,
        value: element.dataset.value ?? element.getAttribute("value") ?? text.trim(),
        label,
        searchText: `${element.dataset.label ?? ""} ${text}`.toLocaleLowerCase(),
      };
    });
    for (const { value, label } of records) knownLabels.set(value, label);
    syncSelection();
    if (!input!.value && !input!.matches(":focus")) showLabel();
    if (!openState) return;
    applyFilter();
    const available = visibleRecords();
    setActive(available.find(({ element }) => element === active?.element) ?? available[0] ?? null);
    if (query()) announceResults();
  }

  const loader = options.loadOptions
    ? createOptionsLoader<ComboboxOption>({
        load: options.loadOptions,
        onChange(state, loaded) {
          if (state === "idle" && loadState === "idle") return;
          mutate(() => {
            if (loadState === "idle") authoredNodes = Array.from(listbox.childNodes);
            loadState = state;
            listbox.replaceChildren(...(state === "idle" ? authoredNodes : renderOptions(document, loaded)));
          });
          refresh();
        },
      })
    : null;

  const open = () => {
    sync();
    if (input.disabled || openState) return;
    // Nothing is loaded yet, so there is nothing to show.
    if (loader && loadState === "idle" && records.length === 0) return;
    openState = true;
    applyFilter();
    listbox.hidden = false;
    root.dataset.state = "open";
    input.setAttribute("aria-expanded", "true");
  };
  const close = () => {
    openState = false;
    listbox.hidden = true;
    root.dataset.state = "closed";
    input.setAttribute("aria-expanded", "false");
    setActive(null);
  };
  const openAtSelection = (fallback: "first" | "last" = "first") => {
    if (loadState === "error") loader?.search(input.value);
    open();
    if (!openState) return;
    if (loadState === "loading") announceResults();
    const available = visibleRecords();
    const selected = selectedRecord();
    setActive(
      (selected && available.includes(selected) ? selected : available.at(fallback === "first" ? 0 : -1)) ??
        null,
    );
  };
  const report = () => {
    if (multiple) options.onValuesChange?.([...values]);
    else options.onValueChange?.(values[0] ?? "", values[0] ? labelOf(values[0]) : "");
  };
  const filter = () => {
    sync();
    status.say("");
    if (
      !multiple &&
      input.value === "" &&
      values[0] !== "" &&
      !records.some((record) => record.value === "")
    ) {
      values = [""];
      syncSelection();
      report();
    }
    syncClear();
    loader?.search(query());
    if (loader && loadState === "idle" && records.length === 0) {
      close();
      return;
    }
    if (openState) applyFilter();
    else open();
    setActive(visibleRecords()[0] ?? null);
    if (query()) announceResults();
  };
  /** Replaces the values after a user action. */
  const commit = (next: string[], announcement: string) => {
    values = next;
    syncSelection();
    status.say(announcement);
    report();
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  /** Empties the text without a change of the values. */
  const resetText = () => {
    input.value = "";
    loader?.search("");
    syncClear();
  };
  const remove = (value: string) =>
    commit(
      values.filter((entry) => entry !== value),
      labels.removed(labelOf(value)),
    );
  const selectRecord = (record: OptionRecord) => {
    if (isDisabled(record.element)) return;
    if (!multiple) {
      input.value = record.label;
      values = [record.value];
      close();
      commit(values, "");
      return;
    }
    const { value } = record;
    if (isSelected(record)) remove(value);
    else commit([...values, value], labels.added(record.label));
    resetText();
    if (!openState) return;
    if (records.length === 0) {
      close();
      return;
    }
    applyFilter();
    const available = visibleRecords();
    setActive(available.find((candidate) => candidate.value === value) ?? available[0] ?? null);
  };
  const select = (value: string) => {
    sync();
    const record = records.find((candidate) => candidate.value === value);
    if (record) selectRecord(record);
  };
  const focusInput = () => {
    focusSilently = true;
    input.focus();
    focusSilently = false;
  };
  const clear = () => {
    const removed = values.filter((value) => value !== "");
    resetText();
    close();
    if (removed.length === 0) return;
    commit(multiple ? [] : [""], multiple ? labels.removed(removed.map(labelOf).join(", ")) : "");
  };
  const move = (offset: number) => {
    const available = visibleRecords();
    if (available.length === 0) return;
    const currentIndex = active ? available.indexOf(active) : -1;
    const index = currentIndex < 0 ? (offset > 0 ? 0 : available.length - 1) : currentIndex + offset;
    setActive(available[((index % available.length) + available.length) % available.length] ?? null);
  };

  const chips = multiple
    ? createChips(input, {
        labels,
        focusInput,
        onRemove(value) {
          close();
          remove(value);
        },
      })
    : null;

  cleanup.add(addListener(input, "input", filter));
  cleanup.add(
    addListener(input, "focus", () => {
      if (!focusSilently && (options.openOnFocus ?? true)) {
        openAtSelection();
      }
    }),
  );
  cleanup.add(
    addListener(input, "click", () => {
      if (!openState && (options.openOnFocus ?? true)) openAtSelection();
    }),
  );
  cleanup.add(
    addListener(input, "keydown", (event) => {
      const keyboardEvent = event as KeyboardEvent;
      if (keyboardEvent.isComposing || keyboardEvent.keyCode === 229) return;
      sync();
      if (keyboardEvent.key === "ArrowDown" || keyboardEvent.key === "ArrowUp") {
        keyboardEvent.preventDefault();
        if (openState) move(keyboardEvent.key === "ArrowDown" ? 1 : -1);
        else openAtSelection(keyboardEvent.key === "ArrowDown" ? "first" : "last");
      } else if (keyboardEvent.key === "Home" && openState) {
        keyboardEvent.preventDefault();
        setActive(visibleRecords()[0] ?? null);
      } else if (keyboardEvent.key === "End" && openState) {
        keyboardEvent.preventDefault();
        setActive(visibleRecords().at(-1) ?? null);
      } else if (keyboardEvent.key === "Enter" && active) {
        keyboardEvent.preventDefault();
        selectRecord(active);
      } else if (keyboardEvent.key === "Enter" && openState && loadState === "loading") {
        // The user waits for the options, not for the form.
        keyboardEvent.preventDefault();
      } else if (keyboardEvent.key === "Escape" && openState) {
        keyboardEvent.preventDefault();
        close();
      } else if (keyboardEvent.key === "Tab") {
        close();
      } else if (
        keyboardEvent.key === "Backspace" &&
        multiple &&
        input.value === "" &&
        !input.readOnly &&
        !keyboardEvent.repeat
      ) {
        const last = values.at(-1);
        if (last !== undefined) remove(last);
      }
    }),
  );
  if (clearButton) {
    attributes.remember(clearButton, "hidden");
    cleanup.add(
      addListener(clearButton, "click", () => {
        clear();
        focusInput();
      }),
    );
  }
  // Keep focus in the input while the listbox is clicked or its scrollbar is dragged.
  cleanup.add(addListener(listbox, "mousedown", (event) => event.preventDefault()));
  cleanup.add(
    addListener(listbox, "click", (event) => {
      sync();
      const target = eventElement(event)?.closest<HTMLElement>(optionSelector);
      if (!target || isDisabled(target)) return;
      const record = records.find((candidate) => candidate.element === target);
      if (record) {
        input.focus();
        selectRecord(record);
      }
    }),
  );
  cleanup.add(
    addListener(document, "pointerdown", (event) => {
      const target = eventElement(event);
      if (target && !root.contains(target)) close();
    }),
  );

  cleanup.add(
    addListener(root, "focusout", (event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      if (next && root.contains(next)) return;
      close();
      if (multiple) resetText();
      else {
        const label = committedLabel();
        if (values[0] !== "" && label !== undefined && input.value !== label) {
          input.value = label;
          loader?.search("");
        }
      }
    }),
  );
  cleanup.add(
    onFormReset(input, () => {
      const isChanged =
        values.length !== initialValues.length ||
        values.some((value, index) => value !== initialValues[index]);
      values = initialValues;
      status.say("");
      loader?.search("");
      showLabel();
      syncSelection();
      close();
      if (isChanged) report();
    }),
  );

  observer.observe(listbox, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["data-value", "data-label"],
  });
  refresh();
  if (!input.value) showLabel();
  close();

  return {
    open,
    close,
    select,
    clear,
    getValue: () => values[0] ?? "",
    getValues: () => values.filter((value) => value !== ""),
    isOpen: () => openState,
    destroy() {
      cleanup.destroy();
      loader?.destroy();
      observer.disconnect();
      message.remove();
      if (loadState !== "idle") listbox.replaceChildren(...authoredNodes);
      chips?.destroy();
      status.destroy();
      attributes.restore();
    },
  };
}

/** Builds the option markup for loaded options. */
function renderOptions(document: Document, options: readonly ComboboxOption[]): HTMLElement[] {
  const create = (className: string, text?: string) => {
    const element = document.createElement("div");
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  return groupComboboxOptions(options).flatMap((group) => {
    const elements = group.options.map((option) => {
      const element = create("cf-combobox__option");
      element.setAttribute("role", "option");
      element.dataset.value = option.value;
      element.dataset.label = option.label;
      if (option.disabled) element.setAttribute("aria-disabled", "true");
      const label = document.createElement("span");
      label.textContent = option.label;
      element.append(label);
      if (option.description) {
        const description = document.createElement("span");
        description.className = "cf-combobox__option-description";
        description.textContent = option.description;
        element.append(" ", description);
      }
      return element;
    });
    if (group.label === undefined) return elements;
    const container = create("cf-combobox__group");
    const heading = create("cf-combobox__group-label", group.label);
    heading.id = createId("cf-combobox-group");
    container.setAttribute("role", "group");
    container.setAttribute("aria-labelledby", heading.id);
    container.append(heading, ...elements);
    return [container];
  });
}
