import { addListener, createAttributeStore, createCleanup, onFormReset } from "./internal/dom.js";
import type { Controller } from "./types.js";
import { createValueCommit } from "./value-commit.js";

export interface ColorFieldControllerOptions {
  /** Receives `#rrggbb` for each change in the color picker and for finished text, and "" for an empty field. */
  onValueChange?: (value: string) => void;
  /** Receives the color when the person has finished a change. It follows `onValueChange`. */
  onValueCommit?: (value: string) => void;
}

export interface ColorFieldController extends Controller {
  getValue(): string;
}

/** Writes `#rgb` and `#rrggbb`, with or without `#`, as `#rrggbb` in lower case. Returns null for other text. */
export function normalizeHexColor(text: string): string | null {
  const digits = /^#?([\da-f]{3}|[\da-f]{6})$/iu.exec(text.trim())?.[1]?.toLowerCase();
  if (!digits) return null;
  return `#${digits.length === 3 ? digits.replaceAll(/./gu, "$&$&") : digits}`;
}

/** Keeps a native color input and a text input with the hexadecimal value equal. */
export function createColorFieldController(
  root: HTMLElement,
  options: ColorFieldControllerOptions = {},
): ColorFieldController {
  const swatch = root.querySelector<HTMLInputElement>("input[type='color']");
  const input = root.querySelector<HTMLInputElement>("input:not([type='color'])");
  if (!swatch || !input) throw new Error("ColorField requires a color input and a text input.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const commits = createValueCommit<string>((value) => options.onValueCommit?.(value));
  let value = normalizeHexColor(input.value) ?? "";
  let writing = false;

  const sync = () => {
    if (value) swatch.value = value;
    attributes.set(swatch, "data-empty", value ? null : "");
  };
  const report = (next: string) => {
    if (next === value) return;
    commits.change(value, next);
    value = next;
    sync();
    options.onValueChange?.(next);
  };
  /** Text that is not a color returns to the last one. */
  const settle = () => {
    const next = input.value.trim() === "" ? "" : (normalizeHexColor(input.value) ?? value);
    if (input.value !== next) input.value = next;
    report(next);
  };
  const dispatch = (type: "input" | "change") => {
    writing = true;
    input.dispatchEvent(new Event(type, { bubbles: true }));
    writing = false;
  };

  cleanup.add(
    addListener(swatch, "input", () => {
      input.value = swatch.value;
      report(swatch.value);
      dispatch("input");
    }),
  );
  cleanup.add(
    addListener(swatch, "change", () => {
      input.value = swatch.value;
      report(swatch.value);
      dispatch("change");
      commits.commit();
    }),
  );
  // Capture on the root corrects the text before change listeners on the input read it.
  cleanup.add(
    addListener(
      root,
      "change",
      (event) => {
        if (event.target !== input || writing) return;
        settle();
        commits.commit();
      },
      true,
    ),
  );
  cleanup.add(
    addListener(input, "blur", () => {
      settle();
      commits.commit();
    }),
  );
  cleanup.add(
    addListener(input, "keydown", (event) => {
      if ((event as KeyboardEvent).key !== "Escape" || event.defaultPrevented || input.value === value)
        return;
      // The same key must not also close a dialog around the field.
      event.preventDefault();
      input.value = value;
    }),
  );
  cleanup.add(
    onFormReset(input, () => {
      settle();
      sync();
      commits.commit();
    }),
  );
  sync();

  return {
    getValue: () => value,
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
