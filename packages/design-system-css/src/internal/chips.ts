import type { ChipLabels } from "../types.js";
import { addListener, createCleanup, ownerDocument } from "./dom.js";

export const chipLabels: ChipLabels = {
  remove: (label) => `Remove ${label}`,
  added: (label) => `Added ${label}`,
  removed: (label) => `Removed ${label}`,
};

/**
 * Reads the texts of a component from its root: `data-added-label` replaces `added`.
 * A placeholder such as `{label}` stands for the argument.
 */
export function readLabels<Labels extends object>(root: HTMLElement, defaults: Labels): Labels {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => {
      const text = root.dataset[`${key}Label`];
      if (text === undefined) return [key, fallback];
      return [
        key,
        typeof fallback === "function"
          ? (value: string | number) => text.replace(/\{\w+\}/, () => String(value))
          : text,
      ];
    }),
  ) as Labels;
}

/** The polite live region of a component. It is created if the markup has none. */
export function createStatus(root: HTMLElement, hook: string): { say(text: string): void; destroy(): void } {
  const authored = root.querySelector<HTMLElement>(`[${hook}]`);
  const status = authored ?? ownerDocument(root).createElement("span");
  if (!authored) {
    status.className = "cf-visually-hidden";
    status.setAttribute("aria-live", "polite");
    status.setAttribute(hook, "");
    root.append(status);
  }
  return {
    say: (text) => {
      status.textContent = text;
    },
    destroy() {
      if (authored) authored.textContent = "";
      else status.remove();
    },
  };
}

/** Replaces the options of the hidden select that submits the values. */
export function writeValues(select: HTMLSelectElement | null, items: readonly ChipItem[]): void {
  select?.replaceChildren(
    ...items.map(({ value, label }) => {
      const option = ownerDocument(select).createElement("option");
      option.value = value;
      option.textContent = label;
      // A form reset keeps options that are selected by default.
      option.defaultSelected = true;
      return option;
    }),
  );
}

export interface ChipItem {
  value: string;
  label: string;
}

/** Shows values as removable chips before a text input. */
export function createChips(
  input: HTMLInputElement,
  options: {
    labels: ChipLabels;
    onRemove: (value: string) => void;
    /** Focuses the input after the last chip is removed. */
    focusInput: () => void;
  },
): { render(items: readonly ChipItem[]): void; destroy(): void } {
  const document = ownerDocument(input);
  const cleanup = createCleanup();
  const chips = new Map<string, HTMLLIElement>();
  const list = document.createElement("ul");
  list.className = "cf-chips__list";
  // `list-style: none` removes the list semantics in Safari.
  list.setAttribute("role", "list");
  const label = input.labels?.[0]?.id;
  if (label) list.setAttribute("aria-labelledby", label);
  const control = input.parentElement;
  if (control) {
    cleanup.add(
      addListener(control, "mousedown", (event) => {
        if (event.target !== control || input.disabled) return;
        event.preventDefault();
        input.focus();
      }),
    );
  }

  const createChip = ({ value, label: text }: ChipItem) => {
    const chip = document.createElement("li");
    chip.className = "cf-chips__item cf-tag";
    const name = document.createElement("span");
    name.className = "cf-tag__label";
    name.textContent = text;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cf-tag__remove";
    button.setAttribute("aria-label", options.labels.remove(text));
    button.textContent = "×";
    button.addEventListener("click", () => {
      const next = (chip.nextElementSibling ?? chip.previousElementSibling)?.querySelector("button");
      if (next) next.focus();
      else options.focusInput();
      options.onRemove(value);
    });
    chip.append(name, button);
    return chip;
  };

  return {
    render(items) {
      const values = new Set(items.map((item) => item.value));
      for (const [value, chip] of chips) {
        if (values.has(value)) continue;
        chip.remove();
        chips.delete(value);
      }
      items.forEach((item, index) => {
        const chip = chips.get(item.value) ?? createChip(item);
        chips.set(item.value, chip);
        if (list.children[index] !== chip) list.insertBefore(chip, list.children[index] ?? null);
        chip.querySelector("button")!.disabled = input.disabled || input.readOnly;
      });
      if (items.length === 0) list.remove();
      else if (!list.isConnected) input.before(list);
    },
    destroy() {
      cleanup.destroy();
      list.remove();
    },
  };
}
